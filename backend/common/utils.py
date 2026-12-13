"""
General-purpose GatePass utility functions.

Provides timestamps, identifiers and safe public
representations of database records.
"""

import time
import secrets

from datetime import datetime, timezone

from common.config import (
    PASS_ID_PREFIX,
    STATUS_CHECKED_IN,
    MAX_PIN_ATTEMPTS
)


def now_epoch():
    """
    Return the current Unix timestamp in seconds.
    """

    return int(time.time())


def now_iso():
    """
    Return the current UTC timestamp in ISO format.
    """

    return datetime.now(
        timezone.utc
    ).isoformat(
        timespec="microseconds"
    ).replace(
        "+00:00",
        "Z"
    )


def epoch_to_iso(timestamp):
    """
    Convert a Unix timestamp to a UTC ISO string.

    Returns:
        ISO timestamp or None.
    """

    if timestamp is None:
        return None

    return datetime.fromtimestamp(
        int(timestamp),
        tz=timezone.utc
    ).isoformat(
        timespec="microseconds"
    ).replace(
        "+00:00",
        "Z"
    )


def generate_pass_id():
    """
    Generate a random concert pass identifier.

    Returns:
        Pass ID with a 12-character random suffix.
    """

    suffix = secrets.token_hex(6).upper()

    return f"{PASS_ID_PREFIX}-{suffix}"


def generate_challenge_id():
    """
    Generate a unique verification session ID.

    Returns:
        32-character hexadecimal string.
    """

    return secrets.token_hex(16)


def email_reservation_id(email):
    """
    Build the internal key used to enforce one
    invitation per normalized email address.

    Returns:
        Internal reservation record key.
    """

    return f"EMAIL#{email}"


def remaining_attempts(item):
    """
    Calculate how many incorrect PIN attempts remain.

    Returns:
        Non-negative integer.
    """

    failures = int(
        item.get("failedPinAttempts", 0)
    )

    return max(
        0,
        MAX_PIN_ATTEMPTS - failures
    )


def public_pass(item):
    """
    Convert a database pass into safe public data.

    Explicitly selects allowed response fields.

    Never returns PIN hashes, encrypted PINs,
    challenge nonces or other internal secrets.

    Returns:
        Public pass dictionary.
    """

    status = item["status"]

    return {
        "passId": item["passId"],
        "name": item["name"],
        "emailOrRoll": item.get("emailOrRoll"),
        "rollNo": item.get("rollNo", ""),
        "tier": item["tier"],
        "status": status,
        "used": (
            1 if status == STATUS_CHECKED_IN
            else 0
        ),
        "maxUses": 1,
        "checkedInAt": item.get("checkedInAt"),
        "gateId": item.get("gateId"),
        "duplicateCount": int(
            item.get("duplicateCount", 0)
        ),
        "flagged": bool(
            item.get("flagged", False)
        ),
        "pinLocked": (
            remaining_attempts(item) == 0
        )
    }