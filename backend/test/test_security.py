"""
Unit tests for GatePass cryptographic security.

AWS calls are mocked where necessary.

No real AWS resources are required.
"""

import unittest

from unittest.mock import patch

from common.security import (
    generate_nonce,
    generate_pin,
    sign_qr,
    verify_qr,
    hash_pin,
    verify_pin
)


class TestSecurity(unittest.TestCase):
    """
    Test QR signing, PIN generation and hashing.
    """

    def test_nonce_format(self):
        """Ensure QR nonces have the expected format."""

        nonce = generate_nonce()

        self.assertEqual(len(nonce), 32)

        self.assertRegex(
            nonce,
            r"^[a-f0-9]{32}$"
        )

    def test_pin_format(self):
        """Ensure generated PINs contain six digits."""

        for _ in range(100):

            pin = generate_pin()

            self.assertIsInstance(pin, str)

            self.assertRegex(
                pin,
                r"^[0-9]{6}$"
            )

    @patch(
        "common.security.get_qr_secret",
        return_value=b"x" * 32
    )
    def test_valid_qr(self, mock_secret):
        """Ensure a correctly signed QR is accepted."""

        pass_id = "KIIT-AWS-101"

        nonce = generate_nonce()

        payload = sign_qr(
            pass_id,
            nonce
        )

        result = verify_qr(payload)

        self.assertEqual(
            result,
            (pass_id, nonce)
        )

    @patch(
        "common.security.get_qr_secret",
        return_value=b"x" * 32
    )
    def test_tampered_pass_id(self, mock_secret):
        """Reject a QR whose pass identifier was changed."""

        payload = sign_qr(
            "KIIT-AWS-101",
            generate_nonce()
        )

        tampered = payload.replace(
            "KIIT-AWS-101",
            "KIIT-AWS-999",
            1
        )

        self.assertIsNone(
            verify_qr(tampered)
        )

    @patch(
        "common.security.get_qr_secret",
        return_value=b"x" * 32
    )
    def test_tampered_signature(self, mock_secret):
        """Reject a QR with a modified signature."""

        payload = sign_qr(
            "KIIT-AWS-101",
            generate_nonce()
        )

        last_character = (
            "0" if payload[-1] != "0"
            else "1"
        )

        tampered = (
            payload[:-1] + last_character
        )

        self.assertIsNone(
            verify_qr(tampered)
        )

    def test_malformed_qr(self):
        """Reject malformed QR data."""

        invalid_payloads = [
            "",
            "fake-qr",
            None,
            "invalid.signature",
            12345
        ]

        for payload in invalid_payloads:

            self.assertIsNone(
                verify_qr(payload)
            )

    def test_correct_pin(self):
        """Accept a PIN matching its salted hash."""

        pin = "083729"

        digest, salt = hash_pin(pin)

        self.assertTrue(
            verify_pin(
                pin,
                digest,
                salt
            )
        )

    def test_wrong_pin(self):
        """Reject a PIN that does not match the hash."""

        digest, salt = hash_pin("123456")

        self.assertFalse(
            verify_pin(
                "654321",
                digest,
                salt
            )
        )

    def test_unique_salts(self):
        """Ensure identical PINs receive different salts."""

        hash_one, salt_one = hash_pin(
            "123456"
        )

        hash_two, salt_two = hash_pin(
            "123456"
        )

        self.assertNotEqual(
            salt_one,
            salt_two
        )

        self.assertNotEqual(
            hash_one,
            hash_two
        )


if __name__ == "__main__":

    unittest.main()