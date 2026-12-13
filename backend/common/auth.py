"""
Authentication and authorization helpers.

API Gateway validates Cognito JWT signatures.

These functions read the verified claims supplied
by API Gateway and enforce backend permissions.
"""

import json
import boto3

from common.config import (
    ADMIN_GROUP,
    GUEST_GROUP,
    ALLOWED_EMAIL_DOMAIN
)

from common.responses import ApiError


def get_claims(event):
    """
    Extract verified Cognito JWT claims.

    Input:
        API Gateway HTTP API event.

    Returns:
        Dictionary of verified JWT claims.

    Raises:
        ApiError 401 if authentication is missing.
    """

    claims = (
        event.get("requestContext", {})
        .get("authorizer", {})
        .get("jwt", {})
        .get("claims", {})
    )

    if not claims or not claims.get("sub"):

        raise ApiError(
            401,
            "UNAUTHORIZED",
            "Please sign in."
        )

    # Only Cognito access tokens are accepted.

    if claims.get("token_use") != "access":

        raise ApiError(
            401,
            "INVALID_TOKEN",
            "A valid access token is required."
        )

    return claims


def get_groups(claims):
    """
    Extract Cognito group memberships.

    Input:
        Verified JWT claims.

    Returns:
        Set of group names.
    """

    groups = claims.get("cognito:groups", [])

    if isinstance(groups, list):
        return set(groups)

    if isinstance(groups, str):

        # API Gateway can represent array claims
        # as strings.

        try:
            parsed = json.loads(groups)

            if isinstance(parsed, list):
                return set(parsed)

        except json.JSONDecodeError:
            pass

        return {
            group.strip(" []\"'")
            for group in groups.split(",")
            if group.strip(" []\"'")
        }

    return set()


def require_admin(event):
    """
    Require membership in the admin group.

    Returns:
        Verified JWT claims.

    Raises:
        ApiError 403 for non-admin users.
    """

    claims = get_claims(event)

    if ADMIN_GROUP not in get_groups(claims):

        raise ApiError(
            403,
            "FORBIDDEN",
            "Administrator access is required."
        )

    return claims


def require_guest(event):
    """
    Require membership in the guest group.

    Returns:
        Verified JWT claims.

    Raises:
        ApiError 403 for unauthorized users.
    """

    claims = get_claims(event)

    if GUEST_GROUP not in get_groups(claims):

        raise ApiError(
            403,
            "FORBIDDEN",
            "Guest access is required."
        )

    return claims


def get_access_token(event):
    """
    Extract the Bearer token from request headers.

    Returns:
        Cognito access token string.

    Raises:
        ApiError 401 if the header is invalid.
    """

    headers = {
        key.lower(): value
        for key, value in
        (event.get("headers") or {}).items()
    }

    authorization = headers.get(
        "authorization",
        ""
    )

    parts = authorization.split()

    if (
        len(parts) != 2
        or parts[0].lower() != "bearer"
    ):

        raise ApiError(
            401,
            "UNAUTHORIZED",
            "Access token is missing."
        )

    return parts[1]


def get_verified_guest_email(event):
    """
    Retrieve the authenticated guest's verified email.

    Cognito access tokens do not necessarily contain
    the email address, so we retrieve the user's
    attributes through Cognito GetUser.

    Returns:
        Normalized verified KIIT email address.

    Raises:
        ApiError if the account is unauthorized
        or the email is not verified.
    """

    require_guest(event)

    token = get_access_token(event)

    cognito = boto3.client("cognito-idp")

    try:

        result = cognito.get_user(
            AccessToken=token
        )

    except cognito.exceptions.NotAuthorizedException:

        raise ApiError(
            401,
            "INVALID_TOKEN",
            "Your login session has expired."
        )

    attributes = {
        item["Name"]: item["Value"]
        for item in result.get(
            "UserAttributes",
            []
        )
    }

    email = attributes.get(
        "email",
        ""
    ).strip().lower()

    verified = attributes.get(
        "email_verified",
        "false"
    ).lower()

    if verified != "true":

        raise ApiError(
            403,
            "EMAIL_NOT_VERIFIED",
            "Verify your email before accessing your pass."
        )

    if not email.endswith(ALLOWED_EMAIL_DOMAIN):

        raise ApiError(
            403,
            "INVALID_EMAIL_DOMAIN",
            "A verified KIIT email is required."
        )

    return email