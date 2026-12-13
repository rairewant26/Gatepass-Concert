"""
Input validation for GatePass.

Never assume frontend validation is sufficient.
Every backend endpoint must validate incoming data.
"""

import json
import re
import base64

from datetime import datetime

from common.config import (
    ALLOWED_EMAIL_DOMAIN,
    PASS_TIERS,
    ROSTER_FILTERS,
    DEFAULT_PAGE_SIZE,
    MAX_PAGE_SIZE
)

from common.responses import ApiError


def parse_body(event):
    """
    Parse an API Gateway JSON request body.

    Returns:
        Dictionary containing request fields.

    Raises:
        ApiError 400 for invalid JSON or body format.
    """

    body = event.get("body")

    if not isinstance(body, str):

        raise ApiError(
            400,
            "INVALID_BODY",
            "A JSON request body is required."
        )

    try:

        if event.get("isBase64Encoded"):

            body = base64.b64decode(
                body,
                validate=True
            ).decode("utf-8")

        if len(body.encode("utf-8")) > 16_384:

            raise ValueError("Request body too large")

        data = json.loads(body)

    except (
        ValueError,
        UnicodeError,
        TypeError
    ):

        raise ApiError(
            400,
            "INVALID_JSON",
            "Invalid JSON request body."
        )

    if not isinstance(data, dict):

        raise ApiError(
            400,
            "INVALID_BODY",
            "The request body must be a JSON object."
        )

    return data


def validate_name(value):
    """
    Validate an attendee's full name.

    Returns:
        Cleaned name string.

    Raises:
        ApiError 400 for invalid names.
    """

    if not isinstance(value, str):

        raise ApiError(
            400,
            "INVALID_NAME",
            "A guest name is required."
        )

    value = value.strip()

    if not 2 <= len(value) <= 100:

        raise ApiError(
            400,
            "INVALID_NAME",
            "Name must contain 2 to 100 characters."
        )

    if any(ord(char) < 32 for char in value):

        raise ApiError(
            400,
            "INVALID_NAME",
            "Name contains invalid characters."
        )

    return value


def validate_email(value):
    """
    Validate and normalize an email address from any domain.

    Returns:
        Lowercase email address.

    Raises:
        ApiError 400 for invalid email addresses.
    """

    if not isinstance(value, str):
        raise ApiError(
            400,
            "INVALID_EMAIL",
            "An email address is required."
        )

    email = value.strip().lower()

    pattern = r"^[^\s@]+@[^\s@]+\.[^\s@]+$"

    if not re.fullmatch(pattern, email):
        raise ApiError(
            400,
            "INVALID_EMAIL",
            "Please enter a valid email address."
        )

    return email

    if (
        len(email) > 254
        or not re.fullmatch(pattern, email)
        or not email.endswith(ALLOWED_EMAIL_DOMAIN)
    ):

        raise ApiError(
            400,
            "INVALID_EMAIL_DOMAIN",
            "Enter a valid @kiit.ac.in email address."
        )

    return email


def validate_roll(value):
    """
    Validate an optional student roll number.

    Returns:
        Cleaned roll number string.
    """

    if value is None or value == "":
        return ""

    if not isinstance(value, str):

        raise ApiError(
            400,
            "INVALID_ROLL",
            "Roll number must be a string."
        )

    value = value.strip()

    if not re.fullmatch(
        r"[A-Za-z0-9-]{1,30}",
        value
    ):

        raise ApiError(
            400,
            "INVALID_ROLL",
            "Invalid roll number."
        )

    return value


def validate_tier(value):
    """
    Validate a concert pass tier.

    Returns:
        Uppercase pass tier.

    Raises:
        ApiError 400 for unsupported tiers.
    """

    if not isinstance(value, str):

        raise ApiError(
            400,
            "INVALID_TIER",
            "Select a valid pass tier."
        )

    tier = value.strip().upper()

    if tier not in PASS_TIERS:

        raise ApiError(
            400,
            "INVALID_TIER",
            "Unsupported pass tier."
        )

    return tier


def validate_pass_id(value):
    """
    Validate a GatePass identifier.

    Returns:
        Cleaned pass ID.

    Raises:
        ApiError 400 for malformed identifiers.
    """

    if not isinstance(value, str):

        raise ApiError(
            400,
            "INVALID_PASS_ID",
            "Pass ID is required."
        )

    value = value.strip().upper()

    if not re.fullmatch(
        r"KIIT-AWS-[A-Z0-9]{3,32}",
        value
    ):

        raise ApiError(
            400,
            "INVALID_PASS_ID",
            "Invalid Pass ID format."
        )

    return value


def validate_gate_id(value):
    """
    Validate the gate identifier.

    Example:
        GATE-01

    Returns:
        Normalized gate ID.
    """

    if not isinstance(value, str):

        raise ApiError(
            400,
            "INVALID_GATE",
            "Gate ID is required."
        )

    gate_id = value.strip().upper()

    if not re.fullmatch(
        r"GATE-[A-Z0-9]{1,12}",
        gate_id
    ):

        raise ApiError(
            400,
            "INVALID_GATE",
            "Invalid gate identifier."
        )

    return gate_id


def validate_pin(value):
    """
    Validate a six-digit PIN.

    PINs must be strings to preserve leading zeroes.

    Returns:
        Validated PIN string.
    """

    if (
        not isinstance(value, str)
        or not re.fullmatch(r"[0-9]{6}", value)
    ):

        raise ApiError(
            400,
            "INVALID_PIN_FORMAT",
            "PIN must contain exactly six digits."
        )

    return value


def validate_challenge_id(value):
    """
    Validate a verification challenge identifier.

    Returns:
        Validated challenge ID string.
    """

    if (
        not isinstance(value, str)
        or not re.fullmatch(
            r"[a-f0-9]{32}",
            value
        )
    ):

        raise ApiError(
            400,
            "INVALID_CHALLENGE",
            "Invalid verification challenge."
        )

    return value


def validate_filter(value):
    """
    Validate a roster filter.

    Returns:
        Supported filter string.
    """

    if value not in ROSTER_FILTERS:

        raise ApiError(
            400,
            "INVALID_FILTER",
            "Unsupported roster filter."
        )

    return value


def validate_limit(value=None):
    """
    Validate a pagination page size.

    Returns:
        Integer between 1 and MAX_PAGE_SIZE.
    """

    if value is None:
        return DEFAULT_PAGE_SIZE

    try:
        limit = int(value)

    except (TypeError, ValueError):

        raise ApiError(
            400,
            "INVALID_LIMIT",
            "Limit must be an integer."
        )

    if not 1 <= limit <= MAX_PAGE_SIZE:

        raise ApiError(
            400,
            "INVALID_LIMIT",
            "Limit must be between 1 and 100."
        )

    return limit


def validate_since(value):
    """
    Validate an optional ISO 8601 timestamp.

    Returns:
        Timezone-aware datetime or None.
    """

    if value is None:
        return None

    try:

        parsed = datetime.fromisoformat(
            value.replace("Z", "+00:00")
        )

        if parsed.tzinfo is None:
            raise ValueError("Timezone required")

        return parsed

    except (ValueError, AttributeError):

        raise ApiError(
            400,
            "INVALID_TIMESTAMP",
            "Use an ISO 8601 timestamp with timezone."
        )


def validate_search(value):
    """
    Validate a roster search term.

    Returns:
        Lowercase search string.
    """

    if value is None:
        return ""

    if (
        not isinstance(value, str)
        or len(value) > 100
    ):

        raise ApiError(
            400,
            "INVALID_SEARCH",
            "Invalid search query."
        )

    return value.strip().lower()