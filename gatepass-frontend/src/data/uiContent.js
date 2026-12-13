/**
 * Shared UI constants and backend-supported values.
 */

export const CONCERT_INFO = Object.freeze({
  artist: "The Weeknd",
  title: "After Hours Til Dawn",
  venue: "DY Patil Stadium",
  city: "Mumbai, India",
  date: "19 December 2026",
  time: "18:30 IST",
});

export const PASS_TIERS = Object.freeze([
  "GENERAL",
  "VIP",
  "BACKSTAGE",
  "STAFF",
]);

export const GATES = Object.freeze([
  "GATE-01",
  "GATE-02",
]);

export const DEFAULT_GATE = GATES[0];

export const MAX_PIN_ATTEMPTS = 3;

export const PIN_EXPIRY_SECONDS = 120;

export const POLLING_INTERVALS = Object.freeze({
  GUEST_PASS: 3000,
  STATS: 15000,
  AUDIT_LOG: 5000,
});

export const ROSTER_FILTERS = Object.freeze([
  { value: "all", label: "All" },
  { value: "invited", label: "Invited" },
  { value: "checked_in", label: "Checked In" },
  { value: "flagged", label: "Flagged" },
]);

export const VERIFICATION_MESSAGES = Object.freeze({
  IDLE: "Scan a credential to begin.",

  VALID_AWAITING_PIN:
    "Credential verified. Enter the guest PIN.",

  FORGED:
    "Invalid or unrecognized credential.",

  ALREADY_CHECKED_IN:
    "This credential has already been redeemed.",

  DUPLICATE_BLOCKED:
    "Duplicate entry attempt blocked.",

  INVALID_PIN:
    "Incorrect PIN. Please try again.",

  PIN_LOCKED:
    "Maximum PIN attempts reached.",

  PIN_EXPIRED:
    "The PIN has expired. Scan the credential again.",

  CHALLENGE_IN_PROGRESS:
    "This credential is being verified at another gate.",

  CHALLENGE_MISMATCH:
    "The verification challenge is no longer valid.",

  ENTRY_GRANTED:
    "Entry authorized successfully.",

  ERROR:
    "Verification failed. Please try again.",
});

export const PIN_STATUS_MESSAGES = Object.freeze({
  WAITING_FOR_SCAN:
    "Present your QR credential at the entry gate.",

  READY:
    "Share your PIN with authorized gate staff.",

  EXPIRED:
    "Request a new verification scan.",

  LOCKED:
    "Contact an administrator.",

  USED:
    "This credential has been redeemed.",
});

export const FLOATING_MOTES = Object.freeze([
  { left: "12%", top: "18%", delay: "0s", duration: "18s" },
  { left: "78%", top: "24%", delay: "3s", duration: "22s" },
  { left: "38%", top: "72%", delay: "6s", duration: "20s" },
  { left: "88%", top: "64%", delay: "2s", duration: "24s" },
  { left: "21%", top: "84%", delay: "8s", duration: "19s" },
]);

// Validate a backend-supported gate identifier.
export function isValidGate(gateId) {
  return GATES.includes(gateId);
}

// Validate a backend-supported credential tier.
export function isValidTier(tier) {
  return PASS_TIERS.includes(tier);
}

// Return a readable tier label.
export function getTierLabel(tier) {
  const labels = {
    GENERAL: "General Admission",
    VIP: "VIP",
    BACKSTAGE: "Backstage",
    STAFF: "Staff",
  };

  return labels[tier] || tier || "Unknown";
}

// Return the message associated with an outcome.
export function getVerificationMessage(outcome) {
  return (
    VERIFICATION_MESSAGES[outcome] ||
    VERIFICATION_MESSAGES.ERROR
  );
}

// Convert an audit event identifier into readable text.
export function getAuditEventLabel(eventType) {
  return String(eventType || "UNKNOWN_EVENT")
    .replace(/_/g, " ")
    .toUpperCase();
}