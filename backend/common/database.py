"""
DynamoDB database helpers.

Provides shared database connections, record lookup,
transaction serialization and pagination utilities.
"""

import json
import base64

from functools import lru_cache

import boto3

from boto3.dynamodb.types import TypeSerializer
from boto3.dynamodb.conditions import Key

from common.config import (
    PASSES_TABLE,
    AUDIT_TABLE,
    EMAIL_INDEX
)

from common.responses import ApiError


@lru_cache(maxsize=1)
def dynamodb_resource():
    """
    Create a reusable DynamoDB resource connection.

    Returns:
        Boto3 DynamoDB resource.
    """

    return boto3.resource("dynamodb")


@lru_cache(maxsize=1)
def dynamodb_client():
    """
    Create a reusable low-level DynamoDB client.

    Used for atomic transactions.

    Returns:
        Boto3 DynamoDB client.
    """

    return boto3.client("dynamodb")


def passes_table():
    """
    Return the configured Passes table object.
    """

    return dynamodb_resource().Table(
        PASSES_TABLE
    )


def audit_table():
    """
    Return the configured AuditLog table object.
    """

    return dynamodb_resource().Table(
        AUDIT_TABLE
    )


def get_pass(pass_id):
    """
    Retrieve one pass using its primary key.

    Strongly consistent reads ensure that a recent
    check-in is visible immediately.

    Returns:
        Pass dictionary or None.
    """

    result = passes_table().get_item(
        Key={
            "passId": pass_id
        },
        ConsistentRead=True
    )

    item = result.get("Item")

    # Internal email reservation records are not
    # valid concert passes.

    if item and item.get("recordType") != "PASS":
        return None

    return item


def get_pass_by_email(email):
    """
    Find the pass belonging to a verified email.

    Uses the EmailIndex global secondary index.

    Returns:
        Current pass dictionary or None.

    Raises:
        ApiError if duplicate ownership is detected.
    """

    result = passes_table().query(
        IndexName=EMAIL_INDEX,
        KeyConditionExpression=Key(
            "emailOrRoll"
        ).eq(email),
        Limit=2
    )

    items = result.get("Items", [])

    if not items:
        return None

    if len(items) > 1:

        raise ApiError(
            500,
            "DUPLICATE_OWNERSHIP",
            "Multiple invitations require administrator review."
        )

    # GSI reads are eventually consistent.
    # Read the main table again for current status.

    item = get_pass(
        items[0]["passId"]
    )

    if (
        not item
        or item.get("emailOrRoll") != email
    ):
        return None

    return item


def serialize_item(item):
    """
    Convert a Python dictionary into DynamoDB's
    low-level AttributeValue format.

    Returns:
        Serialized DynamoDB dictionary.
    """

    serializer = TypeSerializer()

    return {
        key: serializer.serialize(value)
        for key, value in item.items()
    }


def encode_cursor(key):
    """
    Convert a DynamoDB pagination key into
    a URL-safe string.

    Returns:
        Encoded cursor or None.
    """

    if not key:
        return None

    raw = json.dumps(
        key,
        separators=(",", ":")
    ).encode("utf-8")

    return base64.urlsafe_b64encode(
        raw
    ).decode("ascii")


def decode_cursor(
    cursor,
    required_keys
):
    """
    Decode and validate a pagination cursor.

    Inputs:
        cursor: Encoded pagination string.
        required_keys: Expected key names.

    Returns:
        DynamoDB key dictionary or None.

    Raises:
        ApiError 400 for malformed cursors.
    """

    if not cursor:
        return None

    try:

        if len(cursor) > 2048:
            raise ValueError("Cursor too large")

        raw = base64.b64decode(
            cursor,
            altchars=b"-_",
            validate=True
        )

        key = json.loads(
            raw.decode("utf-8")
        )

        if not isinstance(key, dict):
            raise ValueError("Invalid key")

        if set(key.keys()) != set(required_keys):
            raise ValueError("Invalid key fields")

        if not all(
            isinstance(value, str)
            and 0 < len(value) <= 512
            for value in key.values()
        ):
            raise ValueError("Invalid key values")

        return key

    except (
        ValueError,
        TypeError,
        UnicodeError
    ):

        raise ApiError(
            400,
            "INVALID_CURSOR",
            "Invalid pagination cursor."
        )


def iter_passes():
    """
    Iterate over all concert passes.

    Used for hackathon-scale roster statistics.

    Internal reservation records are excluded.

    Yields:
        Individual pass dictionaries.
    """

    table = passes_table()

    parameters = {
        "ConsistentRead": True
    }

    while True:

        result = table.scan(
            **parameters
        )

        for item in result.get("Items", []):

            if item.get("recordType") == "PASS":
                yield item

        last_key = result.get(
            "LastEvaluatedKey"
        )

        if not last_key:
            break

        parameters["ExclusiveStartKey"] = (
            last_key
        )