"""
POST /passes

Creates a new single-entry concert pass.

Only administrators can issue passes.

A DynamoDB transaction creates:
    1. The concert pass.
    2. An email reservation record.
    3. An append-only audit event.

The reservation prevents issuing multiple passes
to the same email, even during concurrent requests.
"""

from botocore.exceptions import ClientError

from common.auth import require_admin

from common.config import (
    PASSES_TABLE,
    STATUS_INVITED
)

from common.responses import (
    api_handler,
    success,
    ApiError
)

from common.validation import (
    parse_body,
    validate_name,
    validate_email,
    validate_roll,
    validate_tier
)

from common.security import (
    generate_nonce,
    sign_qr
)

from common.database import (
    dynamodb_client,
    serialize_item,
    passes_table
)

from common.utils import (
    generate_pass_id,
    email_reservation_id,
    now_iso,
    public_pass
)

from common.audit import (
    build_audit_event,
    audit_transaction_item
)


@api_handler
def lambda_handler(event, context):
    """
    Issue a concert pass.

    Inputs:
        name: Attendee's full name.
        email: Verified-account email address.
        rollNo: Optional college roll number.
        tier: GENERAL, VIP, BACKSTAGE or STAFF.

    Returns:
        HTTP 201 with the issued pass.

    Errors:
        400: Invalid input.
        403: Caller is not an administrator.
        409: Email already has an invitation.
    """

    # Step 1: Check administrator permissions.

    claims = require_admin(event)

    # Step 2: Parse and validate incoming JSON.

    body = parse_body(event)

    name = validate_name(body.get("name"))

    email = validate_email(
        body.get("email") or body.get("emailOrRoll")
    )

    roll_no = validate_roll(
        body.get("rollNo")
    )

    tier = validate_tier(
        body.get("tier")
    )

    # Step 3: Generate a unique pass identifier
    # and a random QR nonce.

    pass_id = generate_pass_id()

    nonce = generate_nonce()

    timestamp = now_iso()

    qr_payload = sign_qr(
        pass_id,
        nonce
    )

    # Step 4: Construct the database record.
    # No PIN exists until the first valid scan.

    item = {
        "passId": pass_id,
        "recordType": "PASS",

        "name": name,
        "emailOrRoll": email,
        "rollNo": roll_no,
        "tier": tier,

        "qrNonce": nonce,

        "status": STATUS_INVITED,

        "checkedInAt": None,
        "gateId": None,

        "duplicateCount": 0,
        "flagged": False,

        "failedPinAttempts": 0,

        "createdAt": timestamp,
        "createdBy": claims["sub"]
    }

    # Step 5: Reserve this email address.
    #
    # DynamoDB GSIs do not enforce uniqueness.
    # This extra record ensures that one email
    # can only receive one pass.
    #
    # Notice that this record does not contain
    # emailOrRoll, so it will not enter EmailIndex.

    reservation = {
        "passId": email_reservation_id(email),
        "recordType": "EMAIL_RESERVATION",
        "ownerPassId": pass_id,
        "createdAt": timestamp
    }

    # Step 6: Construct the audit event.

    audit_event = build_audit_event(
        event_type="PASS_ISSUED",
        message=f"{tier} concert pass issued.",
        pass_id=pass_id,
        name=name,
        actor_id=claims["sub"]
    )

    # Step 7: Save everything atomically.
    #
    # Either all three records are created,
    # or none of them are created.

    try:

        dynamodb_client().transact_write_items(
            TransactItems=[
                {
                    "Put": {
                        "TableName": PASSES_TABLE,

                        "Item": serialize_item(item),

                        "ConditionExpression": (
                            "attribute_not_exists(passId)"
                        )
                    }
                },
                {
                    "Put": {
                        "TableName": PASSES_TABLE,

                        "Item": serialize_item(
                            reservation
                        ),

                        "ConditionExpression": (
                            "attribute_not_exists(passId)"
                        )
                    }
                },

                audit_transaction_item(
                    audit_event
                )
            ]
        )

    except ClientError as error:

        code = error.response["Error"]["Code"]

        if code == "TransactionCanceledException":

            # Check whether the email reservation
            # already exists before reporting a
            # duplicate invitation.

            existing = passes_table().get_item(
                Key={
                    "passId": email_reservation_id(
                        email
                    )
                },
                ConsistentRead=True
            ).get("Item")

            if existing:

                raise ApiError(
                    409,
                    "PASS_ALREADY_EXISTS",
                    "This email already has a concert pass."
                )

        # Unexpected AWS errors are handled by
        # the shared api_handler decorator.

        raise

    # Step 8: Return only safe public information.

    response = public_pass(item)

    response["qrPayload"] = qr_payload

    return success(
        response,
        status_code=201
    )