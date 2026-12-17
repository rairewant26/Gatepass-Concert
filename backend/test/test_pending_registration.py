
"""Unit tests for the admin-only pending registrations endpoint."""

import json
import unittest

from datetime import datetime, timezone
from unittest.mock import patch

from handlers import list_pending_registrations as handler


def event_for(group):
    return {
        "requestContext": {
            "authorizer": {
                "jwt": {
                    "claims": {
                        "sub": "test-user",
                        "token_use": "access",
                        "cognito:groups": [group],
                    }
                }
            }
        }
    }


def user(
    email,
    *,
    name=None,
    verified=True,
    enabled=True,
    status="CONFIRMED"
):
    attributes = [
        {"Name": "email", "Value": email},
        {
            "Name": "email_verified",
            "Value": str(verified).lower()
        },
    ]

    if name is not None:
        attributes.append({
            "Name": "name",
            "Value": name
        })

    return {
        "Username": email,
        "Enabled": enabled,
        "UserStatus": status,
        "UserCreateDate": datetime(
            2026, 12, 15, 10, 30,
            tzinfo=timezone.utc
        ),
        "Attributes": attributes,
    }


class TestPendingRegistrations(unittest.TestCase):

    def test_guest_cannot_list_registrations(self):

        with patch.object(handler.boto3, "client") as client:
            response = handler.lambda_handler(
                event_for("guest"), None
            )

        self.assertEqual(response["statusCode"], 403)
        client.assert_not_called()


    def test_missing_pool_configuration_is_an_error(self):

        with patch.object(handler, "USER_POOL_ID", ""):
            response = handler.lambda_handler(
                event_for("admin"), None
            )

        self.assertEqual(response["statusCode"], 500)

        self.assertEqual(
            json.loads(response["body"])["error"]["code"],
            "REGISTRATION_CONFIG_MISSING"
        )


    @patch.object(handler, "USER_POOL_ID", "test_pool")
    @patch.object(handler, "iter_passes")
    @patch.object(handler.boto3, "client")
    def test_pending_matches_normalized_emails_and_all_cognito_pages(
        self, client, iter_passes
    ):

        cognito = client.return_value

        cognito.list_users_in_group.side_effect = [
            {
                "Users": [
                    user("Pending@Example.com"),
                    user("issued@example.com"),
                    user("unverified@example.com", verified=False),
                    user("unconfirmed@example.com", status="UNCONFIRMED"),
                    user("disabled@example.com", enabled=False)
                ],
                "NextToken": "next-page"
            },
            {
                "Users": [
                    user("checked-in@example.com"),
                    user(
                        "another@example.com",
                        name="Another Guest"
                    ),
                ]
            }
        ]

        iter_passes.return_value = iter([
            {
                "emailOrRoll": "ISSUED@EXAMPLE.COM",
                "status": "INVITED"
            },
            {
                "emailOrRoll": "checked-in@example.com",
                "status": "CHECKED_IN"
            },
        ])

        response = handler.lambda_handler(
            event_for("admin"), None
        )

        self.assertEqual(response["statusCode"], 200)

        body = json.loads(response["body"])

        self.assertTrue(body["success"])
        self.assertEqual(body["data"]["count"], 2)

        by_email = {
            item["email"]: item
            for item in body["data"]["items"]
        }

        self.assertEqual(
            set(by_email),
            {"pending@example.com", "another@example.com"}
        )

        self.assertIsNone(
            by_email["pending@example.com"]["name"]
        )

        self.assertEqual(
            by_email["another@example.com"]["name"],
            "Another Guest"
        )

        self.assertEqual(
            by_email["pending@example.com"]["registeredAt"],
            "2026-12-15T10:30:00Z"
        )

        self.assertEqual(
            cognito.list_users_in_group
            .call_args_list[1].kwargs["NextToken"],
            "next-page"
        )


    @patch.object(handler, "USER_POOL_ID", "test_pool")
    @patch.object(handler, "iter_passes")
    @patch.object(handler.boto3, "client")
    def test_no_registrations_returns_empty_without_table_scan(
        self, client, scan
    ):

        client.return_value.list_users_in_group.return_value = {
            "Users": []
        }

        response = handler.lambda_handler(
            event_for("admin"), None
        )

        self.assertEqual(
            json.loads(response["body"])["data"],
            {"items": [], "count": 0}
        )

        scan.assert_not_called()


    @patch.object(handler, "USER_POOL_ID", "test_pool")
    @patch.object(handler, "iter_passes")
    @patch.object(handler.boto3, "client")
    def test_all_guests_issued_returns_empty(self, client, scan):

        client.return_value.list_users_in_group.return_value = {
            "Users": [user("issued@example.com")]
        }

        scan.return_value = iter([
            {"emailOrRoll": "issued@example.com"}
        ])

        response = handler.lambda_handler(
            event_for("admin"), None
        )

        self.assertEqual(
            json.loads(response["body"])["data"],
            {"items": [], "count": 0}
        )


if __name__ == "__main__":
    unittest.main()
