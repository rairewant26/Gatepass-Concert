"""
POST /gate/verify

Processes a camera QR scan or manual Pass ID lookup.

Possible outcomes:
    FORGED
    ALREADY_CHECKED_IN
    DUPLICATE_BLOCKED
    VALID_AWAITING_PIN

A valid unused pass receives a temporary
six-digit verification challenge.

Duplicate attempts are counted and audited.
"""

from botocore.exceptions import ClientError

from common.auth import require_admin

from common.config import (
    PASSES_TABLE,
    STATUS_INVITED,
    STATUS_CHECKED_IN,
    MAX_PIN_ATTEMPTS,
    PIN_EXPIRY_SECONDS
)

from common.responses import (
    api_handler,
    success,
    ApiError
)

from common.validation import (
    parse_body,
    validate_pass_id,
    validate_gate_id
)

from common.security import (
    verify_qr,
    generate_pin,
    hash_pin,
    encrypt_pin
)

from common.database import (
    get_pass,
    dynamodb_client,
    serialize_item
)

from common.utils import (
    now_epoch,
    epoch_to_iso,
    generate_challenge_id,
    remaining_attempts
)

from common.audit import (
    log_event,
    build_audit_event,
    audit_transaction_item
)


def forged_response(
    gate_id,
    actor_id,
    pass_id=None
):
    """
    Record and reject a forged or unknown pass.

    Returns:
        HTTP 200 with FORGED outcome.

    Raises:
        AWS error if audit logging fails.
    """

    log_event(
        event_type="FORGED_REJECTED",
        message="Invalid or unregistered concert pass.",
        pass_id=pass_id,
        gate_id=gate_id,
        actor_id=actor_id
    )

    return success({
        "outcome": "FORGED",
        "message": (
            "Invalid or unregistered concert pass."
        )
    })


def already_checked_in_response(
    item,
    gate_id,
    actor_id
):
    """
    Handle manual lookup of a redeemed pass.

    Does not increase the duplicate counter.

    Returns:
        Original entry time and gate information.
    """

    log_event(
        event_type="ALREADY_CHECKED_IN",
        message="Previously redeemed pass manually looked up.",
        pass_id=item["passId"],
        name=item["name"],
        gate_id=gate_id,
        actor_id=actor_id
    )

    return success({
        "outcome": "ALREADY_CHECKED_IN",
        "passId": item["passId"],
        "name": item["name"],
        "tier": item["tier"],
        "checkedInAt": item.get("checkedInAt"),
        "originalGateId": item.get("gateId"),
        "message": (
            "This attendee has already entered."
        )
    })


def block_duplicate(
    item,
    gate_id,
    actor_id
):
    """
    Atomically increment the duplicate counter
    and append a duplicate audit event.

    Inputs:
        item: Previously redeemed pass.
        gate_id: Gate attempting another entry.
        actor_id: Authenticated administrator.

    Returns:
        Updated pass record.

    Raises:
        AWS error if the transaction fails.
    """

    audit_event = build_audit_event(
        event_type="DUPLICATE_BLOCKED",
        message="Previously redeemed pass presented again.",
        pass_id=item["passId"],
        name=item["name"],
        gate_id=gate_id,
        actor_id=actor_id
    )

    dynamodb_client().transact_write_items(
        TransactItems=[
            {
                "Update": {
                    "TableName": PASSES_TABLE,

                    "Key": serialize_item({
                        "passId": item["passId"]
                    }),

                    "UpdateExpression": (
                        "SET flagged = :true "
                        "ADD duplicateCount :one"
                    ),

                    "ConditionExpression": (
                        "#status = :checked"
                    ),

                    "ExpressionAttributeNames": {
                        "#status": "status"
                    },

                    "ExpressionAttributeValues":
                        serialize_item({
                            ":true": True,
                            ":one": 1,
                            ":checked": STATUS_CHECKED_IN
                        })
                }
            },

            audit_transaction_item(
                audit_event
            )
        ]
    )

    return get_pass(item["passId"])


def duplicate_response(
    item,
    gate_id,
    actor_id
):
    """
    Block a reused QR and construct the
    frontend's duplicate alert response.
    """

    updated = block_duplicate(
        item,
        gate_id,
        actor_id
    )

    return success({
        "outcome": "DUPLICATE_BLOCKED",
        "passId": updated["passId"],
        "name": updated["name"],
        "tier": updated["tier"],

        "checkedInAt": updated.get(
            "checkedInAt"
        ),

        "originalGateId": updated.get(
            "gateId"
        ),

        "attemptedGateId": gate_id,

        "duplicateCount": int(
            updated["duplicateCount"]
        ),

        "flagged": True,

        "message": (
            "Suspected duplicate QR detected. "
            "Entry denied."
        )
    })


def redeemed_response(
    item,
    gate_id,
    actor_id,
    scanned_qr
):
    """
    Distinguish a manual lookup from a QR replay.

    Returns:
        DUPLICATE_BLOCKED for QR submissions,
        ALREADY_CHECKED_IN for manual lookups.
    """

    if scanned_qr:

        return duplicate_response(
            item,
            gate_id,
            actor_id
        )

    return already_checked_in_response(
        item,
        gate_id,
        actor_id
    )


def challenge_response(item):
    """
    Return the active verification challenge.

    Never returns the plaintext PIN or PIN hash.
    """

    return success({
        "outcome": "VALID_AWAITING_PIN",

        "passId": item["passId"],
        "name": item["name"],
        "tier": item["tier"],

        "challengeId": item["challengeId"],

        "gateId": item["challengeGateId"],

        "pinExpiresAt": epoch_to_iso(
            item["pinExpiresAt"]
        ),

        "remainingAttempts": remaining_attempts(
            item
        ),

        "message": (
            "Valid pass. Enter the attendee's "
            "verification PIN."
        )
    })


def existing_challenge_response(
    item,
    gate_id,
    actor_id
):
    """
    Handle an already active verification challenge.

    Returns:
        Existing challenge for the same gate and actor.

    Raises:
        ApiError 409 if another session owns it.
    """

    same_gate = (
        item.get("challengeGateId") == gate_id
    )

    same_actor = (
        item.get("challengeActorId") == actor_id
    )

    if not same_gate or not same_actor:

        log_event(
            event_type="CONFIRM_REJECTED",
            message="Another verification session is active.",
            pass_id=item["passId"],
            name=item["name"],
            gate_id=gate_id,
            actor_id=actor_id
        )

        raise ApiError(
            409,
            "CHALLENGE_IN_PROGRESS",
            "Verification is already active at another session."
        )

    log_event(
        event_type="VALID_SCAN",
        message="Existing verification challenge reused.",
        pass_id=item["passId"],
        name=item["name"],
        gate_id=gate_id,
        actor_id=actor_id
    )

    return challenge_response(item)


@api_handler
def lambda_handler(event, context):
    """
    Verify a QR payload or manual Pass ID.

    Inputs:
        qrPayload OR passId.
        gateId.

    Returns:
        Scan outcome or verification challenge.

    Errors:
        400: Invalid request.
        409: Another verification session is active.
        423: PIN verification is locked.
    """

    claims = require_admin(event)

    actor_id = claims["sub"]

    body = parse_body(event)

    gate_id = validate_gate_id(
        body.get("gateId")
    )

    qr_payload = body.get("qrPayload")

    manual_pass_id = body.get("passId")

    # Exactly one input must be supplied.

    if (
        ("qrPayload" in body)
        == ("passId" in body)
    ):

        raise ApiError(
            400,
            "INVALID_INPUT",
            "Provide either qrPayload or passId."
        )

    scanned_qr = "qrPayload" in body

    nonce = None

    # Step 1: Authenticate the QR signature
    # before accessing DynamoDB.

    if scanned_qr:

        verified = verify_qr(qr_payload)

        if not verified:

            return forged_response(
                gate_id,
                actor_id
            )

        pass_id, nonce = verified

    else:

        try:

            pass_id = validate_pass_id(
                manual_pass_id
            )

        except ApiError:

            return forged_response(
                gate_id,
                actor_id
            )

    # Step 2: Retrieve the pass.

    item = get_pass(pass_id)

    if not item:

        return forged_response(
            gate_id,
            actor_id,
            pass_id
        )

    # Confirm that the QR nonce matches the
    # nonce originally issued for this pass.

    if (
        scanned_qr
        and item.get("qrNonce") != nonce
    ):

        return forged_response(
            gate_id,
            actor_id,
            pass_id
        )

    # Step 3: Reject already redeemed passes.

    if item["status"] == STATUS_CHECKED_IN:

        return redeemed_response(
            item,
            gate_id,
            actor_id,
            scanned_qr
        )

    # Step 4: Reject locked verification.

    if remaining_attempts(item) == 0:

        log_event(
            event_type="PIN_LOCKED",
            message="Scan rejected because verification is locked.",
            pass_id=pass_id,
            name=item["name"],
            gate_id=gate_id,
            actor_id=actor_id
        )

        raise ApiError(
            423,
            "PIN_LOCKED",
            "Administrator override is required."
        )

    # Step 5: Reuse an existing unexpired
    # challenge rather than generating another.

    current_time = now_epoch()

    if (
        item.get("challengeId")
        and int(item.get("pinExpiresAt", 0))
            > current_time
    ):

        return existing_challenge_response(
            item,
            gate_id,
            actor_id
        )

    # Step 6: Generate a new random PIN.

    challenge_id = generate_challenge_id()

    pin = generate_pin()

    pin_hash, pin_salt = hash_pin(pin)

    ciphertext = encrypt_pin(
        pin,
        pass_id,
        challenge_id
    )

    # Start the expiration period after
    # the cryptographic operations finish.

    current_time = now_epoch()

    expires_at = (
        current_time + PIN_EXPIRY_SECONDS
    )

    audit_event = build_audit_event(
        event_type="VALID_SCAN",
        message="Verification challenge generated.",
        pass_id=pass_id,
        name=item["name"],
        gate_id=gate_id,
        actor_id=actor_id
    )

    # Step 7: Save the challenge atomically.
    #
    # Conditions ensure that:
    # - The pass is still unused.
    # - The attempt limit has not been reached.
    # - Another gate has not created a challenge.

    try:

        dynamodb_client().transact_write_items(
            TransactItems=[
                {
                    "Update": {
                        "TableName": PASSES_TABLE,

                        "Key": serialize_item({
                            "passId": pass_id
                        }),

                        "UpdateExpression": (
                            "SET challengeId = :challenge, "
                            "challengeGateId = :gate, "
                            "challengeActorId = :actor, "
                            "pinHash = :hash, "
                            "pinSalt = :salt, "
                            "pinCiphertext = :cipher, "
                            "pinExpiresAt = :expiry"
                        ),

                        "ConditionExpression": (
                            "#status = :invited "
                            "AND failedPinAttempts < :max "
                            "AND ("
                            "attribute_not_exists(pinExpiresAt) "
                            "OR pinExpiresAt <= :now"
                            ")"
                        ),

                        "ExpressionAttributeNames": {
                            "#status": "status"
                        },

                        "ExpressionAttributeValues":
                            serialize_item({
                                ":challenge": challenge_id,
                                ":gate": gate_id,
                                ":actor": actor_id,
                                ":hash": pin_hash,
                                ":salt": pin_salt,
                                ":cipher": ciphertext,
                                ":expiry": expires_at,
                                ":invited": STATUS_INVITED,
                                ":max": MAX_PIN_ATTEMPTS,
                                ":now": current_time
                            })
                    }
                },

                audit_transaction_item(
                    audit_event
                )
            ]
        )

    except ClientError as error:

        if (
            error.response["Error"]["Code"]
            != "TransactionCanceledException"
        ):
            raise

        # A competing request may have changed
        # the pass while we generated the PIN.

        latest = get_pass(pass_id)

        if not latest:
            raise

        if latest["status"] == STATUS_CHECKED_IN:

            return redeemed_response(
                latest,
                gate_id,
                actor_id,
                scanned_qr
            )

        if remaining_attempts(latest) == 0:

            log_event(
                event_type="PIN_LOCKED",
                message="Concurrent scan rejected: PIN locked.",
                pass_id=pass_id,
                name=latest["name"],
                gate_id=gate_id,
                actor_id=actor_id
            )

            raise ApiError(
                423,
                "PIN_LOCKED",
                "Administrator override is required."
            )

        if (
            latest.get("challengeId")
            and int(latest.get("pinExpiresAt", 0))
                > now_epoch()
        ):

            return existing_challenge_response(
                latest,
                gate_id,
                actor_id
            )

        # Do not incorrectly label every AWS
        # transaction failure as a duplicate.

        raise

    # Step 8: Return challenge details to staff.
    # The plaintext PIN is deliberately excluded.

    item.update({
        "challengeId": challenge_id,
        "challengeGateId": gate_id,
        "challengeActorId": actor_id,
        "pinExpiresAt": expires_at
    })

    return challenge_response(item)