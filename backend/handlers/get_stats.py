"""
GET /stats

Calculates the four statistics displayed
on the administrator dashboard.
"""

from common.auth import require_admin

from common.database import iter_passes

from common.config import (
    STATUS_INVITED,
    STATUS_CHECKED_IN
)

from common.responses import (
    api_handler,
    success
)


@api_handler
def lambda_handler(event, context):
    """
    Calculate concert attendance statistics.

    Inputs:
        Authenticated administrator request.

    Returns:
        totalInvited
        verifiedCheckIns
        pendingArrivals
        blockedDuplicates

    Errors:
        403: Administrator access required.
        500: Database operation failed.
    """

    require_admin(event)

    total_invited = 0

    verified_check_ins = 0

    pending_arrivals = 0

    blocked_duplicates = 0

    # iter_passes automatically handles
    # DynamoDB pagination and excludes
    # internal email reservation records.

    for item in iter_passes():

        total_invited += 1

        status = item.get("status")

        if status == STATUS_CHECKED_IN:

            verified_check_ins += 1

        elif status == STATUS_INVITED:

            pending_arrivals += 1

        blocked_duplicates += int(
            item.get("duplicateCount", 0)
        )

    return success({
        "totalInvited": total_invited,

        "verifiedCheckIns":
            verified_check_ins,

        "pendingArrivals":
            pending_arrivals,

        "blockedDuplicates":
            blocked_duplicates
    })