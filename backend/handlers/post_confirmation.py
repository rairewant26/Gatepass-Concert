"""
Cognito Post-Confirmation Lambda trigger.

Automatically assigns newly confirmed users
to the guest authorization group.

Users cannot grant themselves admin access.
"""

import boto3

from common.config import GUEST_GROUP

from common.validation import validate_email

from common.responses import ApiError


def lambda_handler(event, context):
    """
    Assign guest permissions after signup confirmation.

    Inputs:
        Cognito Post-Confirmation trigger event.

    Returns:
        Original Cognito event.

    Raises:
        AWS exception if group assignment fails.
    """

    # Cognito can also invoke Post-Confirmation
    # after a password reset.
    #
    # Only assign the group during initial
    # signup confirmation.

    trigger_source = event.get(
        "triggerSource"
    )

    if trigger_source != "PostConfirmation_ConfirmSignUp":

        return event

    attributes = event.get(
        "request", {}
    ).get(
        "userAttributes", {}
    )

    try:

        validate_email(
            attributes.get("email")
        )

    except ApiError:

        raise ValueError(
            "Invalid registration email."
        ) from None

    # Require verified email ownership.

    if attributes.get("email_verified") != "true":

        raise ValueError(
            "Email verification is required."
        )

    cognito = boto3.client("cognito-idp")

    # Cognito provides the actual User Pool ID
    # and username in its trusted trigger event.

    cognito.admin_add_user_to_group(
        UserPoolId=event["userPoolId"],

        Username=event["userName"],

        GroupName=GUEST_GROUP
    )

    return event