"""
Append-only security audit logging.

Audit events record important operations such as
pass issuance, forged QR rejection, failed PIN
attempts and successful concert entry.
"""

import uuid

from common.config import (
    AUDIT_TABLE,
    AUDIT_EVENT_GROUP
)

from common.database import (
    audit_table,
    serialize_item
)

from common.utils import now_iso


def build_audit_event(
    event_type,
    message,
    pass_id=None,
    name=None,
    gate_id=None,
    actor_id=None
):
    """
    Construct a new audit event.

    Inputs:
        event_type: Machine-readable event category.
        message: Human-readable description.
        pass_id: Associated concert pass.
        name: Associated guest name.
        gate_id: Gate where the event occurred.
        actor_id: Cognito user performing the action.

    Returns:
        DynamoDB audit record dictionary.
    """

    timestamp = now_iso()

    event_id = uuid.uuid4().hex

    return {
        "eventGroup": AUDIT_EVENT_GROUP,

        # ISO timestamps sort chronologically.
        # UUID prevents collisions when two events
        # share the same timestamp.

        "eventKey": f"{timestamp}#{event_id}",

        "eventId": event_id,
        "timestamp": timestamp,
        "type": event_type,
        "passId": pass_id,
        "name": name,
        "gateId": gate_id,
        "message": message,
        "actorId": actor_id
    }


def append_audit(event):
    """
    Insert a new audit event.

    The condition prevents an existing event from
    being overwritten.

    Raises:
        DynamoDB error if insertion fails.
    """

    audit_table().put_item(
        Item=event,
        ConditionExpression=(
            "attribute_not_exists(eventGroup) "
            "AND attribute_not_exists(eventKey)"
        )
    )


def audit_transaction_item(event):
    """
    Build an audit insertion for a DynamoDB
    transaction.

    Allows a pass update and its audit event to
    succeed or fail together.

    Returns:
        DynamoDB transaction Put operation.
    """

    return {
        "Put": {
            "TableName": AUDIT_TABLE,
            "Item": serialize_item(event),
            "ConditionExpression": (
                "attribute_not_exists(eventGroup) "
                "AND attribute_not_exists(eventKey)"
            )
        }
    }


def log_event(
    event_type,
    message,
    pass_id=None,
    name=None,
    gate_id=None,
    actor_id=None
):
    """
    Construct and append an audit event.

    Returns:
        The inserted audit event dictionary.

    Raises:
        DynamoDB error if logging fails.
    """

    event = build_audit_event(
        event_type=event_type,
        message=message,
        pass_id=pass_id,
        name=name,
        gate_id=gate_id,
        actor_id=actor_id
    )

    append_audit(event)

    return event