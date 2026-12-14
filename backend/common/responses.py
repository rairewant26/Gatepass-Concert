"""
Standard HTTP responses for GatePass.

API Gateway expects Lambda functions to return a
specific response structure containing statusCode,
headers and a JSON-encoded body.
"""

import json
from botocore.exceptions import ClientError

from decimal import Decimal
from functools import wraps


class ApiError(Exception):
    """
    Represents an expected application error.

    Inputs:
        status_code: HTTP response status.
        code: Machine-readable error identifier.
        message: Human-readable error message.
        data: Optional additional response data.
    """

    def __init__(
        self,
        status_code,
        code,
        message,
        data=None
    ):
        """Initialize an application error."""

        super().__init__(message)

        self.status_code = status_code
        self.code = code
        self.message = message
        self.data = data


def json_default(value):
    """
    Convert DynamoDB Decimal values into JSON numbers.

    Raises:
        TypeError for unsupported object types.
    """

    if isinstance(value, Decimal):

        if value == value.to_integral_value():
            return int(value)

        return float(value)

    raise TypeError("Unsupported JSON value")


def build_response(status_code, payload):
    """
    Build an API Gateway HTTP response.

    Inputs:
        status_code: HTTP status.
        payload: Dictionary to serialize.

    Returns:
        API Gateway-compatible response dictionary.
    """

    return {
        "statusCode": status_code,
        "headers": {
            "Content-Type": "application/json",
            "Cache-Control": "no-store"
        },
        "body": json.dumps(
            payload,
            default=json_default
        )
    }


def success(data=None, status_code=200):
    """
    Return a successful application response.

    Inputs:
        data: Response information.
        status_code: HTTP status, normally 200.

    Returns:
        Standard success response.
    """

    return build_response(
        status_code,
        {
            "success": True,
            "data": data,
            "error": None
        }
    )


def failure(
    status_code,
    code,
    message,
    data=None
):
    """
    Return a standardized error response.

    Inputs:
        status_code: HTTP error status.
        code: Application error identifier.
        message: User-facing explanation.
        data: Optional additional information.

    Returns:
        Standard error response.
    """

    return build_response(
        status_code,
        {
            "success": False,
            "data": data,
            "error": {
                "code": code,
                "message": message
            }
        }
    )


def api_handler(function):
    """
    Wrap Lambda handlers with standardized error handling.
    """

    @wraps(function)
    def wrapper(event, context):

        try:
            return function(event, context)

        except ApiError as error:

            return failure(
                error.status_code,
                error.code,
                error.message,
                error.data
            )

        except ClientError as error:

            request_id = getattr(
                context,
                "aws_request_id",
                "unknown"
            )

            aws_error = error.response.get("Error", {})

            print(
                "AWS SERVICE ERROR:",
                aws_error.get("Code", "Unknown"),
                "| Operation:",
                error.operation_name,
                "| Request ID:",
                request_id
            )

            # Temporary diagnostic logging for IAM errors.
            if aws_error.get("Code") == "AccessDeniedException":
                print(
                    "ACCESS DENIED DETAILS:",
                    aws_error.get("Message", "Unknown")
                )

            return failure(
                500,
                "INTERNAL_ERROR",
                "An unexpected server error occurred."
            )

        except Exception as error:

            request_id = getattr(
                context,
                "aws_request_id",
                "unknown"
            )

            print(
                "Unhandled backend error:",
                type(error).__name__,
                "Request ID:",
                request_id
            )

            return failure(
                500,
                "INTERNAL_ERROR",
                "An unexpected server error occurred."
            )

    return wrapper