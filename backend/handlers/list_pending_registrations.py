
"""GET /registrations/pending — verified guests without an issued pass."""

from datetime import timezone

import boto3

from common.auth import require_admin
from common.config import GUEST_GROUP, USER_POOL_ID
from common.database import iter_passes
from common.responses import ApiError, api_handler, success
from common.validation import validate_email


def list_registered_guests(cognito, pool_id):
    """Return enabled, confirmed guest accounts with verified email ownership."""

    guests = {}

    params = {
        "UserPoolId": pool_id,
        "GroupName": GUEST_GROUP,
        "Limit": 60
    }

    while True:
        page = cognito.list_users_in_group(**params)

        for user in page.get("Users", []):

            if not user.get("Enabled") or user.get("UserStatus") != "CONFIRMED":
                continue

            attributes = {
                attr["Name"]: attr["Value"]
                for attr in user.get("Attributes", [])
            }

            if attributes.get("email_verified", "").lower() != "true":
                continue

            try:
                email = validate_email(attributes.get("email"))
            except ApiError:
                continue

            created_at = user.get("UserCreateDate")

            guests[email] = {
                "name": attributes.get("name", "").strip() or None,
                "email": email,
                "phone": attributes.get("phone_number", "").strip() or None,
                "registeredAt": (
                    created_at.astimezone(timezone.utc)
                    .isoformat()
                    .replace("+00:00", "Z")
                    if created_at else None
                )
            }

        next_token = page.get("NextToken")

        if not next_token:
            break

        params["NextToken"] = next_token

    return guests


@api_handler
def lambda_handler(event, context):

    # Only administrators can retrieve registrations.
    require_admin(event)

    if not USER_POOL_ID:
        raise ApiError(
            500,
            "REGISTRATION_CONFIG_MISSING",
            "The registrations service is not configured."
        )

    # Retrieve verified guests from Cognito.
    guests = list_registered_guests(
        boto3.client("cognito-idp"),
        USER_POOL_ID
    )

    # Exclude guests who already have a pass.
    # iter_passes excludes internal EMAIL_RESERVATION records.
    if guests:
        for item in iter_passes():

            email = item.get("emailOrRoll")

            if isinstance(email, str):
                guests.pop(email.strip().lower(), None)

    # Sort by registration timestamp, newest first.
    items = sorted(
        guests.values(),
        key=lambda item: item["registeredAt"] or "",
        reverse=True
    )

    return success({
        "items": items,
        "count": len(items)
    })
