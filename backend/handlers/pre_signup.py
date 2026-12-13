"""
Cognito Pre-Sign-up Lambda trigger.

Restricts account registration to valid
@kiit.ac.in email addresses.

This function does not automatically verify
the user's email address.
"""

from common.validation import validate_email

from common.responses import ApiError


def lambda_handler(event, context):
    """
    Validate the email before Cognito creates
    a new user account.

    Inputs:
        Cognito Pre-Sign-up trigger event.

    Returns:
        Original Cognito event if registration
        is permitted.

    Raises:
        ValueError if registration is rejected.
    """

    try:

        attributes = event.get(
            "request", {}
        ).get(
            "userAttributes", {}
        )

        email = attributes.get("email")

        # Reuse the same validation rules
        # used during concert pass issuance.

        validate_email(email)

        # Do not automatically confirm users.
        # Cognito must verify their email ownership.

        return event

    except ApiError:

        raise ValueError(
            "Registration is restricted to valid "
            "@kiit.ac.in email addresses."
        ) from None