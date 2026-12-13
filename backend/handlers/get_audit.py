"""
GET /audit

Returns security audit events, newest first.

Supports timestamp-based polling and pagination
for the administrator's live audit panel.
"""

from datetime import timezone

from boto3.dynamodb.conditions import Key

from common.auth import require_admin

from common.config import AUDIT_EVENT_GROUP

from common.database import (
    audit_table,
    encode_cursor,
    decode_cursor
)

from common.validation import (
    validate_since,
    validate_limit
)

from common.responses import (
    api_handler,
    success,
    ApiError
)


def public_audit_event(item):
    """
    Convert an internal audit record into
    a frontend-safe event.

    Inputs:
        item: DynamoDB audit record.

    Returns:
        Dictionary containing public event fields.
    """

    return {
        "eventId": item["eventId"],
        "timestamp": item["timestamp"],
        "type": item["type"],
        "passId": item.get("passId"),
        "name": item.get("name"),
        "gateId": item.get("gateId"),
        "message": item["message"]
    }


@api_handler
def lambda_handler(event, context):
    """
    Retrieve concert audit events.

    Query parameters:
        since: Optional ISO 8601 timestamp.
        limit: Number of returned events.
        cursor: Pagination continuation token.

    Returns:
        Audit events sorted newest first.

    Errors:
        400: Invalid query parameters.
        403: Administrator access required.
        500: Database operation failed.
    """

    require_admin(event)

    params = event.get(
        "queryStringParameters"
    ) or {}

    since = validate_since(
        params.get("since")
    )

    limit = validate_limit(
        params.get("limit", "50")
    )

    cursor = decode_cursor(
        params.get("cursor"),
        ["eventGroup", "eventKey"]
    )

    # All events belong to the single concert.

    condition = Key(
        "eventGroup"
    ).eq(AUDIT_EVENT_GROUP)

    if since:

        # Convert the supplied timestamp to the
        # exact UTC format used by our audit keys.

        normalized = since.astimezone(
            timezone.utc
        ).isoformat(
            timespec="microseconds"
        ).replace(
            "+00:00",
            "Z"
        )

        # Include events at the boundary timestamp.
        # The frontend deduplicates by eventId.

        condition = (
            condition
            & Key("eventKey").gte(
                normalized + "#"
            )
        )

    query_parameters = {
        "KeyConditionExpression": condition,

        # False means descending sort-key order.

        "ScanIndexForward": False,

        "ConsistentRead": True,

        "Limit": limit
    }

    if cursor:

        if cursor["eventGroup"] != AUDIT_EVENT_GROUP:

            raise ApiError(
                400,
                "INVALID_CURSOR",
                "Invalid audit pagination cursor."
            )

        query_parameters[
            "ExclusiveStartKey"
        ] = cursor

    result = audit_table().query(
        **query_parameters
    )

    items = [
        public_audit_event(item)

        for item in result.get("Items", [])
    ]

    return success({
        "items": items,

        "nextCursor": encode_cursor(
            result.get("LastEvaluatedKey")
        )
    })