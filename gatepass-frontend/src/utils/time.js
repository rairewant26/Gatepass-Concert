/**
 * Timestamp formatting, countdowns and audit utilities.
 */

export const CONCERT_TIME_ZONE = "Asia/Kolkata";

// Convert an ISO timestamp or Unix timestamp into a Date.
function parseDate(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  let date;

  if (value instanceof Date) {
    date = value;
  } else if (typeof value === "number") {
    date = new Date(
      value < 1e12 ? value * 1000 : value
    );
  } else {
    date = new Date(value);
  }

  return Number.isNaN(date.getTime())
    ? null
    : date;
}

// Format a timestamp in Indian Standard Time.
export function formatTime(value) {
  const date = parseDate(value);

  if (!date) return "—";

  return date.toLocaleTimeString("en-IN", {
    timeZone: CONCERT_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
}

// Format a calendar date in Indian Standard Time.
export function formatDate(value) {
  const date = parseDate(value);

  if (!date) return "—";

  return date.toLocaleDateString("en-IN", {
    timeZone: CONCERT_TIME_ZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// Format a complete date and time.
export function formatDateTime(value) {
  const date = parseDate(value);

  if (!date) return "—";

  return `${formatDate(date)}, ${formatTime(date)} IST`;
}

// Return the current UTC timestamp.
export function nowISO() {
  return new Date().toISOString();
}

// Calculate remaining seconds before a PIN expires.
export function getRemainingSeconds(expiresAt) {
  const date = parseDate(expiresAt);

  if (!date) return 0;

  return Math.max(
    0,
    Math.ceil(
      (date.getTime() - Date.now()) / 1000
    )
  );
}

// Check whether a timestamp has expired.
export function isExpired(expiresAt) {
  return getRemainingSeconds(expiresAt) === 0;
}

// Format seconds as MM:SS.
export function formatCountdown(seconds) {
  const total = Math.max(
    0,
    Math.ceil(Number(seconds) || 0)
  );

  const minutes = Math.floor(total / 60);

  const remaining = total % 60;

  return (
    `${String(minutes).padStart(2, "0")}:` +
    `${String(remaining).padStart(2, "0")}`
  );
}

// Format a timestamp relative to the current time.
export function formatRelativeTime(value) {
  const date = parseDate(value);

  if (!date) return "—";

  const seconds = Math.max(
    0,
    Math.floor(
      (Date.now() - date.getTime()) / 1000
    )
  );

  if (seconds < 5) return "Just now";

  if (seconds < 60) {
    return `${seconds}s ago`;
  }

  if (seconds < 3600) {
    return `${Math.floor(seconds / 60)}m ago`;
  }

  if (seconds < 86400) {
    return `${Math.floor(seconds / 3600)}h ago`;
  }

  return formatDateTime(date);
}

// Include an overlap when retrieving new audit events.
export function getAuditSince(
  timestamp,
  overlapSeconds = 10
) {
  const date = parseDate(timestamp);

  if (!date) return undefined;

  return new Date(
    date.getTime() - overlapSeconds * 1000
  ).toISOString();
}

// Merge audit events without displaying duplicate records.
export function mergeAuditEvents(
  previousEvents = [],
  newEvents = [],
  maxEvents = 500
) {
  const events = new Map();

  [...previousEvents, ...newEvents].forEach(
    (event) => {
      if (event?.eventId) {
        events.set(event.eventId, event);
      }
    }
  );

  return Array.from(events.values())
    .sort((a, b) => {
      const timeA =
        parseDate(a.timestamp)?.getTime() || 0;

      const timeB =
        parseDate(b.timestamp)?.getTime() || 0;

      return (
        timeB - timeA ||

        String(b.timestamp).localeCompare(
          String(a.timestamp)
        ) ||

        String(b.eventId).localeCompare(
          String(a.eventId)
        )
      );
    })
    .slice(0, maxEvents);
}