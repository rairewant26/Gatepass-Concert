/**
 * Initial application state.
 * No simulated attendees, QR credentials or PINs.
 */

export const INITIAL_STATS = Object.freeze({
  totalInvited: null,
  verifiedCheckIns: null,
  pendingArrivals: null,
  blockedDuplicates: null,
});

// Create an empty pass issuance form.
export function createInitialIssueForm() {
  return {
    name: "",
    email: "",
    rollNo: "",
    tier: "GENERAL",
  };
}

// Create an empty verification session.
export function createInitialVerification(
  gateId = "GATE-01"
) {
  return {
    phase: "IDLE",
    passId: "",
    challengeId: "",
    gateId,
    guest: null,
    pinExpiresAt: null,
    remainingAttempts: null,
    message: "",
    errorCode: null,
  };
}

// Create independent statistics state.
export function createInitialStats() {
  return {
    ...INITIAL_STATS,
  };
}

// Create the initial attendee roster filters.
export function createInitialRosterFilters() {
  return {
    search: "",
    filter: "all",
  };
}