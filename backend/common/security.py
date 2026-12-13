"""
Cryptographic security functions for GatePass.

Responsibilities:
    1. Generate random QR nonces.
    2. Sign and verify QR payloads.
    3. Generate random six-digit PINs.
    4. Hash PINs with a unique salt.
    5. Encrypt PINs for secure guest retrieval.
"""

import base64
import hashlib
import hmac
import re
import secrets

from functools import lru_cache

import boto3

from common.config import (
    QR_SECRET_PARAMETER,
    PIN_KMS_KEY_ID,
    PIN_HASH_ITERATIONS,
    PIN_LENGTH
)

from common.responses import ApiError


@lru_cache(maxsize=1)
def get_qr_secret():
    """
    Retrieve the QR signing secret from SSM.

    The secret is cached in the warm Lambda process
    to avoid requesting it on every invocation.

    Returns:
        Secret as bytes.

    Raises:
        RuntimeError if configuration is invalid.
    """

    ssm = boto3.client("ssm")

    result = ssm.get_parameter(
        Name=QR_SECRET_PARAMETER,
        WithDecryption=True
    )

    value = result["Parameter"]["Value"]

    try:
        secret = bytes.fromhex(value)

    except ValueError:
        raise RuntimeError(
            "QR signing secret must be hexadecimal."
        )

    if len(secret) < 32:

        raise RuntimeError(
            "QR signing secret must contain at least 32 bytes."
        )

    return secret


def generate_nonce():
    """
    Generate a cryptographically random QR nonce.

    Returns:
        A 32-character hexadecimal string.
    """

    return secrets.token_hex(16)


def sign_qr(pass_id, nonce):
    """
    Generate an HMAC-SHA256 signed QR payload.

    Inputs:
        pass_id: Unique concert pass identifier.
        nonce: Random value stored with the pass.

    Returns:
        passId.nonce.signature string.
    """

    message = f"{pass_id}.{nonce}"

    signature = hmac.new(
        get_qr_secret(),
        message.encode("utf-8"),
        hashlib.sha256
    ).hexdigest()

    return f"{message}.{signature}"


def verify_qr(payload):
    """
    Validate a signed QR payload.

    Signature verification occurs before any
    DynamoDB pass lookup.

    Returns:
        Tuple containing pass ID and nonce,
        or None if the payload is invalid.
    """

    if (
        not isinstance(payload, str)
        or len(payload) > 256
    ):
        return None

    parts = payload.split(".")

    if len(parts) != 3:
        return None

    pass_id, nonce, signature = parts

    if not re.fullmatch(
        r"KIIT-AWS-[A-Z0-9]{3,32}",
        pass_id
    ):
        return None

    if not re.fullmatch(
        r"[a-f0-9]{32}",
        nonce
    ):
        return None

    if not re.fullmatch(
        r"[a-f0-9]{64}",
        signature
    ):
        return None

    expected_payload = sign_qr(
        pass_id,
        nonce
    )

    expected_signature = (
        expected_payload.rsplit(".", 1)[1]
    )

    # Constant-time comparison reduces
    # timing-related information leakage.

    if not hmac.compare_digest(
        signature,
        expected_signature
    ):
        return None

    return pass_id, nonce


def generate_pin():
    """
    Generate a cryptographically random PIN.

    Returns:
        Six-digit string, including leading zeroes.
    """

    number = secrets.randbelow(
        10 ** PIN_LENGTH
    )

    return str(number).zfill(PIN_LENGTH)


def hash_pin(pin, salt=None):
    """
    Hash a PIN using PBKDF2-HMAC-SHA256.

    Inputs:
        pin: Six-digit PIN string.
        salt: Optional existing hexadecimal salt.

    Returns:
        Tuple of hexadecimal hash and salt.
    """

    if salt is None:
        salt = secrets.token_hex(16)

    digest = hashlib.pbkdf2_hmac(
        "sha256",
        pin.encode("utf-8"),
        bytes.fromhex(salt),
        PIN_HASH_ITERATIONS
    )

    return digest.hex(), salt


def verify_pin(pin, expected_hash, salt):
    """
    Compare a submitted PIN against its stored hash.

    Returns:
        True if the PIN is correct.
    """

    actual_hash, _ = hash_pin(
        pin,
        salt
    )

    return hmac.compare_digest(
        actual_hash,
        expected_hash
    )


def pin_encryption_context(
    pass_id,
    challenge_id
):
    """
    Bind encrypted PIN data to its pass and challenge.

    Returns:
        KMS encryption context dictionary.
    """

    return {
        "application": "GatePass2FA",
        "passId": pass_id,
        "challengeId": challenge_id
    }


def encrypt_pin(
    pin,
    pass_id,
    challenge_id
):
    """
    Encrypt a PIN using AWS KMS.

    Only the encrypted representation is stored
    in DynamoDB alongside the salted hash.

    Returns:
        Base64-encoded encrypted PIN.
    """

    if not PIN_KMS_KEY_ID:

        raise RuntimeError(
            "PIN_KMS_KEY_ID is not configured."
        )

    kms = boto3.client("kms")

    result = kms.encrypt(
        KeyId=PIN_KMS_KEY_ID,
        Plaintext=pin.encode("utf-8"),
        EncryptionContext=pin_encryption_context(
            pass_id,
            challenge_id
        )
    )

    return base64.b64encode(
        result["CiphertextBlob"]
    ).decode("ascii")


def decrypt_pin(
    ciphertext,
    pass_id,
    challenge_id
):
    """
    Decrypt a PIN for its authenticated owner.

    This function must only be called after
    validating the guest's identity and ownership.

    Returns:
        Plaintext six-digit PIN.
    """

    if not PIN_KMS_KEY_ID:

        raise RuntimeError(
            "PIN_KMS_KEY_ID is not configured."
        )

    kms = boto3.client("kms")

    result = kms.decrypt(
        KeyId=PIN_KMS_KEY_ID,
        CiphertextBlob=base64.b64decode(
            ciphertext,
            validate=True
        ),
        EncryptionContext=pin_encryption_context(
            pass_id,
            challenge_id
        )
    )

    pin = result["Plaintext"].decode("utf-8")

    if not re.fullmatch(r"[0-9]{6}", pin):

        raise ApiError(
            500,
            "INVALID_STORED_PIN",
            "Verification data is invalid."
        )

    return pin