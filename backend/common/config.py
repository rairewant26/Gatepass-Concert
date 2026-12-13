"""
Central configuration for GatePass 2FA.

All shared constants and environment variable names
are defined here so that every Lambda uses the same
configuration.
"""

import os


# AWS resource names.
# Environment variables allow us to change resources
# without editing the Python source code.

AWS_REGION = os.getenv("AWS_REGION", "ap-south-1")

PASSES_TABLE = os.getenv(
    "PASSES_TABLE",
    "GatePass-Passes"
)

AUDIT_TABLE = os.getenv(
    "AUDIT_TABLE",
    "GatePass-AuditLog"
)

EMAIL_INDEX = os.getenv(
    "EMAIL_INDEX",
    "EmailIndex"
)

QR_SECRET_PARAMETER = os.getenv(
    "QR_SECRET_PARAMETER",
    "/gatepass/security/qr-secret"
)

PIN_KMS_KEY_ID = os.getenv("PIN_KMS_KEY_ID", "")

USER_POOL_ID = os.getenv("USER_POOL_ID", "")


# Registration restrictions.

ALLOWED_EMAIL_DOMAIN = "@kiit.ac.in"


# All available concert pass tiers.
# Change this tuple if the organizer adds another tier.

PASS_TIERS = (
    "GENERAL",
    "VIP",
    "BACKSTAGE",
    "STAFF"
)


# Pass lifecycle states.

STATUS_INVITED = "INVITED"

STATUS_CHECKED_IN = "CHECKED_IN"


# PIN security configuration.

PIN_LENGTH = 6

PIN_EXPIRY_SECONDS = 120

MAX_PIN_ATTEMPTS = 3

PIN_HASH_ITERATIONS = 600_000


# Audit records belong to one concert for this MVP.

AUDIT_EVENT_GROUP = "CONCERT"


# Pagination settings.

DEFAULT_PAGE_SIZE = 20

MAX_PAGE_SIZE = 100


# Prefix for newly generated passes.

PASS_ID_PREFIX = "KIIT-AWS"


# Cognito authorization groups.

ADMIN_GROUP = "admin"

GUEST_GROUP = "guest"


# Allowed roster filters.

ROSTER_FILTERS = (
    "all",
    "invited",
    "checked_in",
    "flagged"
)