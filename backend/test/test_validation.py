"""
Unit tests for GatePass input validation.

Ensures malformed requests are rejected
before reaching the database.
"""

import unittest

from common.responses import ApiError

from common.validation import (
    validate_email,
    validate_name,
    validate_roll,
    validate_tier,
    validate_pin,
    validate_gate_id,
    validate_pass_id,
    validate_challenge_id,
    validate_limit,
    validate_filter,
    validate_since,
    parse_body
)


class TestValidation(unittest.TestCase):
    """
    Test supported and unsupported API inputs.
    """

    def test_valid_email(self):
        """Normalize valid email addresses from any domain."""

        emails = [
            "Student@KIIT.AC.IN",
            "Student@GMAIL.COM",
            "Student@OUTLOOK.COM",
            "Student@YAHOO.COM",
            "Student@EXAMPLE.COM",
        ]

        for email in emails:
            with self.subTest(email=email):
                result = validate_email(email)

                self.assertEqual(
                    result,
                    email.lower()
                )

    def test_invalid_email(self):
        """Reject malformed email addresses."""

        invalid_emails = [
            "studentgmail.com",
            "student@",
            "a@@example.com",
            "a b@example.com",
            "a" * 250 + "@example.com"
        ]

        for email in invalid_emails:
            with self.subTest(email=email):
                with self.assertRaises(ApiError):
                    validate_email(email)

    def test_external_email_domains(self):
        """Accept valid addresses regardless of domain."""

        emails = [
            "student@gmail.com",
            "student@outlook.com",
            "student@yahoo.com",
            "student@example.com"
        ]

        for email in emails:
            with self.subTest(email=email):
                self.assertEqual(
                    validate_email(email),
                    email
                )

    def test_valid_name(self):
        """Remove unnecessary surrounding whitespace."""

        self.assertEqual(
            validate_name(" Demo Guest "),
            "Demo Guest"
        )

    def test_empty_name(self):
        """Reject missing attendee names."""

        with self.assertRaises(ApiError):
            validate_name("")

    def test_valid_roll(self):
        """Accept a valid roll number."""

        self.assertEqual(
            validate_roll("2500101"),
            "2500101"
        )

    def test_valid_tiers(self):
        """Accept every supported concert tier."""

        tiers = (
            "GENERAL",
            "VIP",
            "BACKSTAGE",
            "STAFF"
        )

        for tier in tiers:
            self.assertEqual(
                validate_tier(tier),
                tier
            )

    def test_invalid_tier(self):
        """Reject unsupported concert tiers."""

        with self.assertRaises(ApiError):
            validate_tier("SUPER_ADMIN")

    def test_pin_with_leading_zero(self):
        """Preserve leading zeroes in a valid PIN."""

        self.assertEqual(
            validate_pin("012345"),
            "012345"
        )

    def test_invalid_pin(self):
        """Reject incorrectly formatted PINs."""

        invalid_pins = [
            "12345",
            "1234567",
            "ABCDEF",
            123456,
            None
        ]

        for pin in invalid_pins:
            with self.assertRaises(ApiError):
                validate_pin(pin)

    def test_valid_gate(self):
        """Accept supported gate identifiers."""

        self.assertEqual(
            validate_gate_id("gate-01"),
            "GATE-01"
        )

    def test_invalid_gate(self):
        """Reject malformed gate identifiers."""

        with self.assertRaises(ApiError):
            validate_gate_id("INVALID")

    def test_valid_pass_id(self):
        """Normalize valid concert pass identifiers."""

        self.assertEqual(
            validate_pass_id("kiit-aws-101"),
            "KIIT-AWS-101"
        )

    def test_valid_challenge(self):
        """Accept a correctly formatted challenge ID."""

        challenge = "a" * 32

        self.assertEqual(
            validate_challenge_id(challenge),
            challenge
        )

    def test_invalid_challenge(self):
        """Reject malformed verification sessions."""

        with self.assertRaises(ApiError):
            validate_challenge_id("invalid")

    def test_valid_limit(self):
        """Accept a valid pagination size."""

        self.assertEqual(
            validate_limit("20"),
            20
        )

    def test_invalid_limit(self):
        """Reject excessively large pagination sizes."""

        with self.assertRaises(ApiError):
            validate_limit("1000")

    def test_valid_filter(self):
        """Accept a supported roster filter."""

        self.assertEqual(
            validate_filter("checked_in"),
            "checked_in"
        )

    def test_invalid_filter(self):
        """Reject unsupported roster filters."""

        with self.assertRaises(ApiError):
            validate_filter("unknown")

    def test_valid_timestamp(self):
        """Accept an ISO timestamp with timezone."""

        result = validate_since(
            "2026-12-13T10:00:00Z"
        )

        self.assertIsNotNone(
            result.tzinfo
        )

    def test_invalid_timestamp(self):
        """Reject timestamps without a timezone."""

        with self.assertRaises(ApiError):
            validate_since(
                "2026-12-13T10:00:00"
            )

    def test_valid_json_body(self):
        """Parse a valid API Gateway request body."""

        event = {
            "body": '{"name": "Demo Guest"}'
        }

        self.assertEqual(
            parse_body(event)["name"],
            "Demo Guest"
        )

    def test_invalid_json_body(self):
        """Reject malformed JSON."""

        event = {
            "body": "{invalid"
        }

        with self.assertRaises(ApiError):
            parse_body(event)


if __name__ == "__main__":
    unittest.main()