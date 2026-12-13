"""
POST /passes/unlock

Allows an administrator to unlock a pass
after three incorrect PIN attempts.

Does not reactivate redeemed passes.

Preserves all security history and
duplicate attempt counters.
"""

from botocore.exceptions import ClientError

from common.auth import require_admin

from common.config import (
    PASSES_TABLE,
    STATUS_INVITED,
    STATUS_CHECKED_IN,
    MAX_PIN_ATTEMPTS
)

from common.validation import (
    parse_body,
    validate_pass_id
)

from common.database import (
    get_pass,
    dynamodb_client,
    serialize_item
)

from common.audit import (
    build_audit_event,
    audit_transaction_item
)

from common.responses import (
    api_handler,
    success,
    ApiError
)


def validate_reason(value):
    """
    Validate the administrator's override reason.

    Inputs:
        value: Reason provided in the request.

    Returns:
        Cleaned reason string.

    Raises:
        ApiError 400 for invalid reasons.
    """

    if not isinstance(value, str):

        raise ApiError(
            400,
            "INVALID_REASON",
            "An override reason is required."
        )

    reason = value.strip()

    if not 5 <= len(reason) <= 300:

        raise ApiError(
            400,
            "INVALID_REASON",
            "Reason must contain 5 to 300 characters."
        )

    if any(ord(char) < 32 for char in reason):

        raise ApiError(
            400,
            "INVALID_REASON",
            "Reason contains invalid characters."
        )

    return reason


@api_handler
def lambda_handler(event, context):
    """
    Unlock a pass after failed PIN verification.

    Inputs:
        passId: Concert pass identifier.
        reason: Administrator's justification.

    Returns:
        Unlocked verification status.

    Errors:
        400: Invalid input.
        403: Administrator access required.
        404: Pass does not exist.
        409: Pass already redeemed or not locked.
    """

    claims = require_admin(event)

    body = parse_body(event)

    pass_id = validate_pass_id(
        body.get("passId")
    )

    reason = validate_reason(
        body.get("reason")
    )

    item = get_pass(pass_id)

    if not item:

        raise ApiError(
            404,
            "PASS_NOT_FOUND",
            "Concert pass does not exist."
        )

    # A redeemed pass must remain permanently
    # redeemed, even after administrator override.

    if item["status"] == STATUS_CHECKED_IN:

        raise ApiError(
            409,
            "PASS_ALREADY_USED",
            "A redeemed pass cannot be reactivated."
        )

    failures = int(
        item.get("failedPinAttempts", 0)
    )

    if failures < MAX_PIN_ATTEMPTS:

        raise ApiError(
            409,
            "PASS_NOT_LOCKED",
            "Verification is not currently locked."
        )

    audit_event = build_audit_event(
        event_type="PIN_UNLOCKED",

        message=(
            "Administrator unlocked verification. "
            f"Reason: {reason}"
        ),

        pass_id=pass_id,

        name=item["name"],

        gate_id=item.get("challengeGateId"),

        actor_id=claims["sub"]
    )

    try:

        dynamodb_client().transact_write_items(
            TransactItems=[
                {
                    "Update": {
                        "TableName": PASSES_TABLE,

                        "Key": serialize_item({
                            "passId": pass_id
                        }),

                        # Reset failed attempts.
                        #
                        # Remove the previous challenge
                        # so a new scan is required.
                        #
                        # Do not reset flagged or
                        # duplicateCount.

                        "UpdateExpression": (
                            "SET failedPinAttempts = :zero "
                            "REMOVE challengeId, "
                            "challengeGateId, "
                            "challengeActorId, "
                            "pinHash, pinSalt, "
                            "pinCiphertext, pinExpiresAt"
                        ),

                        "ConditionExpression": (
                            "#status = :invited "
                            "AND failedPinAttempts >= :max"
                        ),

                        "ExpressionAttributeNames": {
                            "#status": "status"
                        },

                        "ExpressionAttributeValues":
                            serialize_item({
                                ":zero": 0,

                                ":invited":
                                    STATUS_INVITED,

                                ":max":
                                    MAX_PIN_ATTEMPTS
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
            == "TransactionCanceledException"
        ):

            latest = get_pass(pass_id)

            if latest:

                if latest["status"] == STATUS_CHECKED_IN:

                    raise ApiError(
                        409,
                        "PASS_ALREADY_USED",
                        "A redeemed pass cannot be reactivated."
                    )

                if int(
                    latest.get("failedPinAttempts", 0)
                ) < MAX_PIN_ATTEMPTS:

                    raise ApiError(
                        409,
                        "PASS_NOT_LOCKED",
                        "Verification is already unlocked."
                    )

        raise

    return success({
        "passId": pass_id,

        "pinLocked": False,

        "remainingAttempts": MAX_PIN_ATTEMPTS,

        "message": (
            "Verification unlocked. "
            "Scan the pass again."
        )
    })