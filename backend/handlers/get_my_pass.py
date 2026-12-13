"""
GET /passes/me

Returns the authenticated guest's digital ID card.

Only the actual owner of a pass can retrieve
its current plaintext verification PIN.

The guest frontend polls this endpoint to detect
when a gate verification challenge is generated.
"""

from common.auth import (
    get_verified_guest_email
)

from common.database import (
    get_pass_by_email
)

from common.security import (
    sign_qr,
    decrypt_pin
)

from common.config import (
    STATUS_CHECKED_IN
)

from common.utils import (
    public_pass,
    now_epoch,
    epoch_to_iso,
    remaining_attempts
)

from common.responses import (
    api_handler,
    success,
    ApiError
)


@api_handler
def lambda_handler(event, context):
    """
    Retrieve the authenticated guest's pass.

    Inputs:
        Cognito access token in Authorization header.

    Returns:
        Guest details, signed QR payload,
        current PIN status and PIN if available.

    Errors:
        401: Invalid authentication.
        403: Unverified email or wrong role.
        404: No pass has been issued.
    """

    # Step 1: Retrieve the guest's verified email
    # directly from Cognito.
    #
    # Never accept an email from the request body
    # because a guest could submit someone else's.

    email = get_verified_guest_email(event)

    # Step 2: Find the guest's own invitation.

    item = get_pass_by_email(email)

    if not item:

        raise ApiError(
            404,
            "PASS_NOT_FOUND",
            "No concert pass has been issued to your account."
        )

    # Step 3: Build the safe digital ID card.

    response = public_pass(item)

    response["qrPayload"] = sign_qr(
        item["passId"],
        item["qrNonce"]
    )

    # Default state: no active verification.

    response["pin"] = None

    response["pinStatus"] = "WAITING_FOR_SCAN"

    response["pinExpiresAt"] = None

    # Step 4: A checked-in guest must never
    # receive another verification PIN.

    if item["status"] == STATUS_CHECKED_IN:

        response["pinStatus"] = "USED"

        return success(response)

    # Step 5: Check whether three incorrect
    # PIN attempts have locked the pass.

    if remaining_attempts(item) == 0:

        response["pinStatus"] = "LOCKED"

        return success(response)

    # Step 6: Check whether a gate has created
    # a verification challenge.

    challenge_id = item.get("challengeId")

    expires_at = item.get("pinExpiresAt")

    ciphertext = item.get("pinCiphertext")

    if not challenge_id or not expires_at:

        return success(response)

    response["pinExpiresAt"] = epoch_to_iso(
        expires_at
    )

    # Step 7: Expired PINs must not be revealed.

    if now_epoch() >= int(expires_at):

        response["pinStatus"] = "EXPIRED"

        return success(response)

    if not ciphertext:

        raise ApiError(
            500,
            "INVALID_CHALLENGE",
            "Verification data is unavailable."
        )

    # Step 8: Decrypt the PIN.
    #
    # This operation happens only after the
    # authenticated guest's ownership has been
    # verified.

    pin = decrypt_pin(
        ciphertext,
        item["passId"],
        challenge_id
    )

    response["pin"] = pin

    response["pinStatus"] = "READY"

    return success(response)