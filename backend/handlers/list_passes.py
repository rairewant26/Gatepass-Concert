"""
GET /passes

Returns a searchable and paginated roster
of concert attendees.

Only administrators can access this endpoint.

Sensitive PIN information is never returned.
"""

from boto3.dynamodb.conditions import Attr

from common.auth import require_admin

from common.database import (
    passes_table,
    encode_cursor,
    decode_cursor
)

from common.validation import (
    validate_search,
    validate_filter,
    validate_limit
)

from common.utils import public_pass

from common.responses import (
    api_handler,
    success
)


def matches_search(item, search):
    """
    Check whether a pass matches a search query.

    Inputs:
        item: DynamoDB pass record.
        search: Lowercase search string.

    Returns:
        True if any searchable field matches.
    """

    if not search:
        return True

    searchable_fields = (
        "name",
        "passId",
        "rollNo",
        "emailOrRoll"
    )

    for field in searchable_fields:

        value = str(
            item.get(field) or ""
        ).lower()

        if search in value:
            return True

    return False


def build_filter(filter_name):
    """
    Build a DynamoDB filter expression.

    Inputs:
        filter_name: Selected roster filter.

    Returns:
        DynamoDB filter condition.
    """

    # Exclude internal email reservation records.

    condition = Attr("recordType").eq("PASS")

    if filter_name == "invited":

        condition = (
            condition
            & Attr("status").eq("INVITED")
        )

    elif filter_name == "checked_in":

        condition = (
            condition
            & Attr("status").eq("CHECKED_IN")
        )

    elif filter_name == "flagged":

        condition = (
            condition
            & Attr("duplicateCount").gt(0)
        )

    return condition


@api_handler
def lambda_handler(event, context):
    """
    Return the administrator's attendee roster.

    Query parameters:
        search: Name, pass ID or roll number.
        filter: all, invited, checked_in, flagged.
        limit: Maximum number of returned records.
        cursor: Pagination continuation token.

    Returns:
        List of safe pass records and nextCursor.

    Errors:
        400: Invalid query parameters.
        403: Administrator access required.
        500: Unexpected database error.
    """

    require_admin(event)

    params = event.get(
        "queryStringParameters"
    ) or {}

    search = validate_search(
        params.get("search")
    )

    filter_name = validate_filter(
        params.get("filter", "all")
    )

    limit = validate_limit(
        params.get("limit")
    )

    cursor = decode_cursor(
        params.get("cursor"),
        ["passId"]
    )

    table = passes_table()

    items = []

    # Limit the number of scan requests per invocation
    # to prevent expensive unbounded database scans.

    max_scan_requests = 20

    for _ in range(max_scan_requests):

        remaining = limit - len(items)

        if remaining <= 0:
            break

        scan_parameters = {
            "FilterExpression": build_filter(
                filter_name
            ),

            # DynamoDB Limit refers to evaluated
            # records, not matching records.

            "Limit": remaining,

            "ConsistentRead": True
        }

        if cursor:

            scan_parameters[
                "ExclusiveStartKey"
            ] = cursor

        result = table.scan(
            **scan_parameters
        )

        for item in result.get("Items", []):

            if matches_search(item, search):

                # Explicitly select safe fields.
                # Never return raw database records.

                items.append(
                    public_pass(item)
                )

        cursor = result.get(
            "LastEvaluatedKey"
        )

        if not cursor:
            break

    return success({
        "items": items,
        "nextCursor": encode_cursor(cursor)
    })