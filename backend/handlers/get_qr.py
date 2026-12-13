"""
GET /passes/{passId}/qr

Returns the signed QR payload for a concert pass.

Used by the administrator's View QR button.

This endpoint never returns a verification PIN.
"""

from common.auth import require_admin

from common.validation import validate_pass_id

from common.database import get_pass

from common.security import sign_qr

from common.responses import (
    api_handler,
    success,
    ApiError
)


@api_handler
def lambda_handler(event, context):
    """
    Retrieve a pass's signed QR payload.

    Inputs:
        passId: API Gateway path parameter.

    Returns:
        Pass ID, attendee name, tier,
        status and signed QR payload.

    Errors:
        400: Invalid pass identifier.
        403: Administrator access required.
        404: Pass does not exist.
    """

    require_admin(event)

    path_parameters = event.get(
        "pathParameters"
    ) or {}

    pass_id = validate_pass_id(
        path_parameters.get("passId")
    )

    item = get_pass(pass_id)

    if not item:

        raise ApiError(
            404,
            "PASS_NOT_FOUND",
            "Concert pass does not exist."
        )

    # Reconstruct the original signed QR
    # using the stored nonce.

    qr_payload = sign_qr(
        item["passId"],
        item["qrNonce"]
    )

    return success({
        "passId": item["passId"],
        "name": item["name"],
        "tier": item["tier"],
        "status": item["status"],
        "qrPayload": qr_payload
    })