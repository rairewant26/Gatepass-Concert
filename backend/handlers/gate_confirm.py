"""
POST /gate/confirm

Verifies the guest's six-digit PIN and permanently
redeems a concert pass.

Security guarantees:
    - Maximum three incorrect PIN attempts.
    - Expiring verification challenges.
    - Challenge bound to gate and administrator.
    - Atomic single-entry enforcement.
    - Transactional audit logging.
"""

from botocore.exceptions import ClientError

from common.auth import require_admin

from common.config import (
    PASSES_TABLE,
    STATUS_INVITED,
    STATUS_CHECKED_IN,
    MAX_PIN_ATTEMPTS
)

from common.responses import (
    api_handler,
    success,
    ApiError
)

from common.validation import (
    parse_body,
    validate_pass_id,
    validate_gate_id,
    validate_pin,
    validate_challenge_id
)

from common.security import verify_pin

from common.database import (
    get_pass,
    dynamodb_client,
    serialize_item
)

from common.utils import (
    now_epoch,
    now_iso,
    remaining_attempts
)

from common.audit import (
    log_event,
    build_audit_event,
    audit_transaction_item
)

# Reuse the duplicate-counting transaction
# already implemented in the scan handler.

from handlers.gate_verify import block_duplicate


def reject_confirmation(
    item,
    gate_id,
    actor_id,
    code,
    message,
    status_code=409,
    event_type="CONFIRM_REJECTED"
):
    """
    Audit and reject an invalid confirmation.

    Raises:
        ApiError with the requested status and code.
    """

    log_event(
        event_type=event_type,
        message=message,
        pass_id=item["passId"],
        name=item["name"],
        gate_id=gate_id,
        actor_id=actor_id
    )

    raise ApiError(
        status_code,
        code,
        message
    )


def reject_duplicate(
    item,
    gate_id,
    actor_id
):
    """
    Record a duplicate confirmation attempt.

    Raises:
        ApiError 409 with original entry details.
    """

    updated = block_duplicate(
        item,
        gate_id,
        actor_id
    )

    raise ApiError(
        409,
        "DUPLICATE_BLOCKED",
        "This pass has already been redeemed.",
        {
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

            "flagged": True
        }
    )


def check_challenge(
    item,
    challenge_id,
    gate_id,
    actor_id
):
    """
    Verify that a confirmation is permitted.

    Checks:
        Pass status.
        Failed attempt count.
        Challenge identity.
        Gate identity.
        Administrator identity.
        Expiration.

    Raises:
        ApiError if any security condition fails.
    """

    if item["status"] == STATUS_CHECKED_IN:

        reject_duplicate(
            item,
            gate_id,
            actor_id
        )

    if remaining_attempts(item) == 0:

        reject_confirmation(
            item,
            gate_id,
            actor_id,
            "PIN_LOCKED",
            "Administrator override is required.",
            status_code=423,
            event_type="PIN_LOCKED"
        )

    if (
        item.get("challengeId") != challenge_id
        or item.get("challengeGateId") != gate_id
        or item.get("challengeActorId") != actor_id
    ):

        reject_confirmation(
            item,
            gate_id,
            actor_id,
            "CHALLENGE_MISMATCH",
            "Scan the pass before confirming entry."
        )

    if now_epoch() >= int(
        item.get("pinExpiresAt", 0)
    ):

        reject_confirmation(
            item,
            gate_id,
            actor_id,
            "PIN_EXPIRED",
            "Verification expired. Scan the pass again.",
            status_code=410,
            event_type="PIN_EXPIRED"
        )


def challenge_conditions():
    """
    Return the shared DynamoDB condition used
    by correct and incorrect PIN transactions.

    This prevents changes to an expired,
    redeemed, locked or replaced challenge.
    """

    return (
        "#status = :invited "
        "AND challengeId = :challenge "
        "AND challengeGateId = :gate "
        "AND challengeActorId = :actor "
        "AND pinExpiresAt > :now "
        "AND failedPinAttempts < :max "
        "AND failedPinAttempts = :previous"
    )


def condition_values(
    item,
    challenge_id,
    gate_id,
    actor_id
):
    """
    Build the values required by the shared
    conditional transaction expression.
    """

    return {
        ":invited": STATUS_INVITED,
        ":challenge": challenge_id,
        ":gate": gate_id,
        ":actor": actor_id,
        ":now": now_epoch(),
        ":max": MAX_PIN_ATTEMPTS,
        ":previous": int(
            item.get("failedPinAttempts", 0)
        )
    }


def record_wrong_pin(
    item,
    challenge_id,
    gate_id,
    actor_id
):
    """
    Atomically record an incorrect PIN attempt.

    The third incorrect attempt locks the pass.

    Raises:
        ApiError 400 for an incorrect PIN.
        ApiError 423 when the pass becomes locked.
        ClientError for a competing database update.
    """

    previous_attempts = int(
        item.get("failedPinAttempts", 0)
    )

    new_attempts = previous_attempts + 1

    locked = (
        new_attempts >= MAX_PIN_ATTEMPTS
    )

    attempts_left = max(
        0,
        MAX_PIN_ATTEMPTS - new_attempts
    )

    values = condition_values(
        item,
        challenge_id,
        gate_id,
        actor_id
    )

    values[":newAttempts"] = new_attempts

    update_expression = (
        "SET failedPinAttempts = :newAttempts"
    )

    # When the third incorrect attempt occurs,
    # flag the pass and remove recoverable PIN data.

    if locked:

        values[":true"] = True

        update_expression += (
            ", flagged = :true "
            "REMOVE pinCiphertext, pinHash, pinSalt"
        )

    failed_event = build_audit_event(
        event_type="PIN_FAILED",
        message=(
            f"Incorrect PIN. "
            f"{attempts_left} attempts remaining."
        ),
        pass_id=item["passId"],
        name=item["name"],
        gate_id=gate_id,
        actor_id=actor_id
    )

    operations = [
        {
            "Update": {
                "TableName": PASSES_TABLE,

                "Key": serialize_item({
                    "passId": item["passId"]
                }),

                "UpdateExpression":
                    update_expression,

                "ConditionExpression":
                    challenge_conditions(),

                "ExpressionAttributeNames": {
                    "#status": "status"
                },

                "ExpressionAttributeValues":
                    serialize_item(values)
            }
        },

        audit_transaction_item(
            failed_event
        )
    ]

    # Record a separate lock event when the
    # third incorrect PIN is submitted.

    if locked:

        lock_event = build_audit_event(
            event_type="PIN_LOCKED",
            message="Maximum PIN attempts reached.",
            pass_id=item["passId"],
            name=item["name"],
            gate_id=gate_id,
            actor_id=actor_id
        )

        operations.append(
            audit_transaction_item(
                lock_event
            )
        )

    dynamodb_client().transact_write_items(
        TransactItems=operations
    )

    if locked:

        raise ApiError(
            423,
            "PIN_LOCKED",
            "Maximum attempts reached. Admin override required.",
            {
                "remainingAttempts": 0,
                "flagged": True,
                "pinLocked": True
            }
        )

    raise ApiError(
        400,
        "INVALID_PIN",
        "Incorrect verification PIN.",
        {
            "remainingAttempts": attempts_left
        }
    )


def grant_entry(
    item,
    challenge_id,
    gate_id,
    actor_id
):
    """
    Permanently redeem an unused concert pass.

    Uses a DynamoDB conditional transaction.

    Returns:
        ENTRY_GRANTED response.

    Raises:
        ClientError if another request has changed
        the pass or challenge.
    """

    timestamp = now_iso()

    values = condition_values(
        item,
        challenge_id,
        gate_id,
        actor_id
    )

    values[":checked"] = STATUS_CHECKED_IN

    values[":timestamp"] = timestamp

    audit_event = build_audit_event(
        event_type="ENTRY_GRANTED",
        message="PIN verified. Single-entry pass redeemed.",
        pass_id=item["passId"],
        name=item["name"],
        gate_id=gate_id,
        actor_id=actor_id
    )

    # The transaction performs two operations:
    #
    # 1. Change the pass to CHECKED_IN.
    # 2. Append the ENTRY_GRANTED audit event.
    #
    # Both operations must succeed together.

    dynamodb_client().transact_write_items(
        TransactItems=[
            {
                "Update": {
                    "TableName": PASSES_TABLE,

                    "Key": serialize_item({
                        "passId": item["passId"]
                    }),

                    "UpdateExpression": (
                        "SET #status = :checked, "
                        "checkedInAt = :timestamp, "
                        "gateId = :gate "
                        "REMOVE pinHash, pinSalt, "
                        "pinCiphertext, pinExpiresAt, "
                        "challengeId, challengeGateId, "
                        "challengeActorId"
                    ),

                    "ConditionExpression":
                        challenge_conditions(),

                    "ExpressionAttributeNames": {
                        "#status": "status"
                    },

                    "ExpressionAttributeValues":
                        serialize_item(values)
                }
            },

            audit_transaction_item(
                audit_event
            )
        ]
    )

    return success({
        "outcome": "ENTRY_GRANTED",

        "passId": item["passId"],
        "name": item["name"],
        "tier": item["tier"],

        "status": STATUS_CHECKED_IN,

        "used": 1,
        "maxUses": 1,

        "checkedInAt": timestamp,

        "gateId": gate_id,

        "message": (
            "Verification successful. Access granted."
        )
    })


@api_handler
def lambda_handler(event, context):
    """
    Verify a PIN and authorize concert entry.

    Inputs:
        passId: Concert pass identifier.
        pin: Six-digit verification PIN.
        gateId: Current entry gate.
        challengeId: Active verification session.

    Returns:
        ENTRY_GRANTED if verification succeeds.

    Errors:
        400: Invalid input or incorrect PIN.
        404: Pass does not exist.
        409: Duplicate or challenge mismatch.
        410: PIN expired.
        423: Verification locked.
    """

    claims = require_admin(event)

    actor_id = claims["sub"]

    body = parse_body(event)

    gate_id = validate_gate_id(
        body.get("gateId")
    )

    # Validate the request before performing
    # cryptographic or database operations.

    try:

        pass_id = validate_pass_id(
            body.get("passId")
        )

        pin = validate_pin(
            body.get("pin")
        )

        challenge_id = validate_challenge_id(
            body.get("challengeId")
        )

    except ApiError:

        log_event(
            event_type="CONFIRM_REJECTED",
            message="Malformed confirmation request.",
            gate_id=gate_id,
            actor_id=actor_id
        )

        raise

    # Retry a small number of times when another
    # concurrent request changes the attempt count.
    #
    # Never retry a completed check-in blindly.

    for attempt in range(3):

        item = get_pass(pass_id)

        if not item:

            log_event(
                event_type="FORGED_REJECTED",
                message="Confirmation attempted for unknown pass.",
                pass_id=pass_id,
                gate_id=gate_id,
                actor_id=actor_id
            )

            raise ApiError(
                404,
                "PASS_NOT_FOUND",
                "Concert pass does not exist."
            )

        # Validate the current challenge state.

        check_challenge(
            item,
            challenge_id,
            gate_id,
            actor_id
        )

        # Compare the submitted PIN with its
        # stored salted hash.
        #
        # This Lambda does not need permission
        # to decrypt the original PIN.

        valid_pin = verify_pin(
            pin,
            item["pinHash"],
            item["pinSalt"]
        )

        try:

            if not valid_pin:

                record_wrong_pin(
                    item,
                    challenge_id,
                    gate_id,
                    actor_id
                )

            return grant_entry(
                item,
                challenge_id,
                gate_id,
                actor_id
            )

        except ClientError as error:

            code = error.response["Error"]["Code"]

            if code != "TransactionCanceledException":
                raise

            # Read the latest state to identify
            # why the transaction failed.

            latest = get_pass(pass_id)

            if not latest:
                raise

            # If another request completed entry,
            # this request becomes a duplicate.

            if latest["status"] == STATUS_CHECKED_IN:

                reject_duplicate(
                    latest,
                    gate_id,
                    actor_id
                )

            # Detect expiry, lock or replacement.

            check_challenge(
                latest,
                challenge_id,
                gate_id,
                actor_id
            )

            # If the attempt counter changed,
            # retry using the latest value.

            if (
                latest.get("failedPinAttempts")
                != item.get("failedPinAttempts")
            ):
                continue

            # An unexplained transaction failure
            # must not be reported as a duplicate.

            raise

    log_event(
        event_type="CONFIRM_REJECTED",
        message="Concurrent verification conflict.",
        pass_id=pass_id,
        gate_id=gate_id,
        actor_id=actor_id
    )

    raise ApiError(
        409,
        "CONCURRENT_REQUEST",
        "Verification changed. Please try again."
    )