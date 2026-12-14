/**
 * Main GatePass application controller.
 *
 * Handles authentication, guest credentials,
 * administrator operations, verification,
 * statistics, roster and audit polling.
 */

import {
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";

import * as api from "../services/api.js";
import * as auth from "../services/auth.js";

import {
  createInitialIssueForm,
  createInitialVerification,
  createInitialStats,
  createInitialRosterFilters,
} from "../data/initialData.js";

import {
  DEFAULT_GATE,
  POLLING_INTERVALS,
  getVerificationMessage,
  isValidGate,
  isValidTier,
} from "../data/uiContent.js";

import {
  getRemainingSeconds,
  getAuditSince,
  mergeAuditEvents,
} from "../utils/time.js";

/**
 * Run an asynchronous polling operation.
 *
 * Stops polling when disabled or when
 * the browser tab becomes hidden.
 */
function useVisiblePolling(enabled, interval, task) {
  const taskRef = useRef(task);

  useEffect(() => {
    taskRef.current = task;
  }, [task]);

  useEffect(() => {
    if (!enabled) return;

    let stopped = false;
    let timer;
    let controller;

    async function run() {
      if (stopped || document.hidden) return;

      controller = new AbortController();

      try {
        await taskRef.current(controller.signal);
      } catch (error) {
        if (
          !controller.signal.aborted &&
          error.code !== "REQUEST_CANCELLED"
        ) {
          console.error("Polling failed:", error.message);
        }
      } finally {
        if (!stopped && !document.hidden) {
          timer = setTimeout(run, interval);
        }
      }
    }

    function handleVisibility() {
      clearTimeout(timer);

      controller?.abort();

      if (!document.hidden && !stopped) {
        run();
      }
    }

    document.addEventListener(
      "visibilitychange",
      handleVisibility
    );

    run();

    return () => {
      stopped = true;

      clearTimeout(timer);

      controller?.abort();

      document.removeEventListener(
        "visibilitychange",
        handleVisibility
      );
    };
  }, [enabled, interval]);
}

/**
 * Central application state and operations.
 */
export function useGatePass({
  guestVisible = true,
  adminVisible = false,
} = {}) {

  // -------------------------------
  // Authentication state
  // -------------------------------

  const [user, setUser] = useState(null);

  const [authLoading, setAuthLoading] =
    useState(true);

  const [authError, setAuthError] =
    useState("");

  const isAdmin = Boolean(user?.isAdmin);

  const isGuest = Boolean(user?.isGuest);

  // -------------------------------
  // Guest credential state
  // -------------------------------

  const [guestPass, setGuestPass] =
    useState(null);

  const [guestError, setGuestError] =
    useState("");

  // -------------------------------
  // Administrator state
  // -------------------------------

  const [passes, setPasses] = useState([]);

  const [stats, setStats] =
    useState(createInitialStats);

  const [auditLog, setAuditLog] =
    useState([]);

  const [adminError, setAdminError] =
    useState("");

  const [selectedQR, setSelectedQR] =
    useState(null);

  // -------------------------------
  // Roster state
  // -------------------------------

  const [rosterFilters, setRosterFilters] =
    useState(createInitialRosterFilters);

  const [rosterLoading, setRosterLoading] =
    useState(false);

  const [rosterCursor, setRosterCursor] =
    useState(null);

  // -------------------------------
  // Pass issuance state
  // -------------------------------

  const [issueForm, setIssueForm] =
    useState(createInitialIssueForm);

  const [issueMessage, setIssueMessage] =
    useState("");

  // -------------------------------
  // Gate verification state
  // -------------------------------

  const [gateId, setGateId] =
    useState(DEFAULT_GATE);

  const [passInput, setPassInput] =
    useState("");

  const [pinInput, setPinInput] =
    useState("");

  const [verification, setVerification] =
    useState(() =>
      createInitialVerification(DEFAULT_GATE)
    );

  const [busy, setBusy] = useState(false);

  // Prevent simultaneous mutation requests.
  const mutationRef = useRef(false);

  // Prevent old responses from updating a new session.
  const sessionVersion = useRef(0);

  // Prevent old roster searches from replacing new ones.
  const rosterVersion = useRef(0);

  // Track the newest audit event.
  const auditTimestampRef = useRef(null);

  // Trigger countdown updates every second.
  const [, setClock] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setClock(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const remainingSeconds =
    getRemainingSeconds(
      verification.pinExpiresAt
    );

  const guestPinSeconds =
    getRemainingSeconds(
      guestPass?.pinExpiresAt
    );

  /**
   * Clear private data after logout
   * or an authentication change.
   */
  const clearPrivateData = useCallback(() => {
    sessionVersion.current += 1;

    rosterVersion.current += 1;

    auditTimestampRef.current = null;

    setGuestPass(null);
    setGuestError("");

    setPasses([]);
    setStats(createInitialStats());
    setAuditLog([]);
    setAdminError("");

    setSelectedQR(null);

    setRosterCursor(null);
    setRosterLoading(false);
    setRosterFilters(
      createInitialRosterFilters()
    );

    setIssueForm(createInitialIssueForm());
    setIssueMessage("");

    setPassInput("");
    setPinInput("");

    setVerification(
      createInitialVerification(DEFAULT_GATE)
    );

    setGateId(DEFAULT_GATE);
  }, []);

  /**
   * Restore the existing Cognito session.
   */
  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const currentUser =
          await auth.getAuthenticatedUser();

        if (active) {
          setUser(currentUser);
        }
      } catch (error) {
        if (active) {
          setAuthError(
            auth.getAuthErrorMessage(error)
          );
        }
      } finally {
        if (active) {
          setAuthLoading(false);
        }
      }
    }

    restoreSession();

    return () => {
      active = false;
    };
  }, []);

  /**
   * Authenticate a user.
   */
  const login = useCallback(
    async (email, password) => {
      setAuthLoading(true);
      setAuthError("");

      try {
        const result =
          await auth.login(email, password);

        if (result.isSignedIn) {
          clearPrivateData();
          setUser(result.user);
        }

        return result;
      } catch (error) {
        setAuthError(
          auth.getAuthErrorMessage(error)
        );

        throw error;
      } finally {
        setAuthLoading(false);
      }
    },
    [clearPrivateData]
  );

  /**
   * Complete an additional Cognito challenge.
   */
  const completeLogin = useCallback(
    async (response) => {
      setAuthLoading(true);
      setAuthError("");

      try {
        const result =
          await auth.completeLogin(response);

        if (result.isSignedIn) {
          clearPrivateData();
          setUser(result.user);
        }

        return result;
      } catch (error) {
        setAuthError(
          auth.getAuthErrorMessage(error)
        );

        throw error;
      } finally {
        setAuthLoading(false);
      }
    },
    [clearPrivateData]
  );

  /**
   * Sign out and remove private information.
   */
  const logout = useCallback(async () => {
    setAuthLoading(true);

    try {
      await auth.logout();

      clearPrivateData();

      setUser(null);
      setAuthError("");
    } catch (error) {
      setAuthError(
        auth.getAuthErrorMessage(error)
      );

      throw error;
    } finally {
      setAuthLoading(false);
    }
  }, [clearPrivateData]);

  /**
   * Retrieve the authenticated guest's own pass.
   */
  const refreshGuestPass = useCallback(
    async (signal) => {
      if (!isGuest) return;

      const version = sessionVersion.current;

      try {
        const result =
          await api.getMyPass(signal);

        if (
          signal?.aborted ||
          version !== sessionVersion.current
        ) {
          return;
        }

        setGuestPass(result.pass || result);
        setGuestError("");
      } catch (error) {
        if (
          signal?.aborted ||
          version !== sessionVersion.current
        ) {
          return;
        }

        setGuestPass(null);
        setGuestError(error.message);
      }
    },
    [isGuest]
  );

  /**
   * Retrieve official attendance statistics.
   */
  const refreshStats = useCallback(
    async (signal) => {
      if (!isAdmin) return;

      const version = sessionVersion.current;

      try {
        const result =
          await api.getStats(signal);

        if (
          !signal?.aborted &&
          version === sessionVersion.current
        ) {
          setStats(result);
        }
      } catch (error) {
        if (
          !signal?.aborted &&
          version === sessionVersion.current
        ) {
          setAdminError(error.message);
        }
      }
    },
    [isAdmin]
  );

  /**
   * Retrieve and merge recent audit records.
   */
  const refreshAudit = useCallback(
    async (signal) => {
      if (!isAdmin) return;

      const version = sessionVersion.current;

      const since = getAuditSince(
        auditTimestampRef.current
      );

      try {
        const events = [];

        let cursor;
        let pageCount = 0;

        do {
          const result = await api.getAudit({
            since,
            limit: 100,
            cursor,
            signal,
          });

          events.push(...(result.items || []));

          cursor = result.nextCursor;

          pageCount += 1;
        } while (
          cursor &&
          pageCount < 20 &&
          !signal?.aborted
        );

        if (
          signal?.aborted ||
          version !== sessionVersion.current
        ) {
          return;
        }

        setAuditLog((previous) => {
          const merged = mergeAuditEvents(
            previous,
            events
          );

          auditTimestampRef.current =
            merged[0]?.timestamp || null;

          return merged;
        });
      } catch (error) {
        if (
          !signal?.aborted &&
          version === sessionVersion.current
        ) {
          setAdminError(error.message);
        }
      }
    },
    [isAdmin]
  );

  /**
   * Retrieve the first page of attendee records.
   */
  const refreshRoster = useCallback(
    async (signal) => {
      if (!isAdmin) return;

      const version = ++rosterVersion.current;

      const session = sessionVersion.current;

      setRosterLoading(true);

      try {
        const result = await api.listPasses({
          search: rosterFilters.search,
          filter: rosterFilters.filter,
          limit: 20,
          signal,
        });

        if (
          signal?.aborted ||
          version !== rosterVersion.current ||
          session !== sessionVersion.current
        ) {
          return;
        }

        setPasses(result.items || []);

        setRosterCursor(
          result.nextCursor || null
        );
      } catch (error) {
        if (
          !signal?.aborted &&
          version === rosterVersion.current &&
          session === sessionVersion.current
        ) {
          setAdminError(error.message);
        }
      } finally {
        if (
          version === rosterVersion.current &&
          session === sessionVersion.current
        ) {
          setRosterLoading(false);
        }
      }
    },
    [isAdmin, rosterFilters]
  );

  /**
   * Retrieve the next roster page.
   */
  const loadMorePasses = useCallback(async () => {
    if (
      !isAdmin ||
      !rosterCursor ||
      rosterLoading
    ) {
      return;
    }

    const version = rosterVersion.current;

    const session = sessionVersion.current;

    setRosterLoading(true);

    try {
      const result = await api.listPasses({
        ...rosterFilters,
        limit: 20,
        cursor: rosterCursor,
      });

      if (
        version !== rosterVersion.current ||
        session !== sessionVersion.current
      ) {
        return;
      }

      setPasses((previous) => {
        const records = new Map();

        [
          ...previous,
          ...(result.items || []),
        ].forEach((pass) => {
          records.set(pass.passId, pass);
        });

        return Array.from(records.values());
      });

      setRosterCursor(
        result.nextCursor || null
      );
    } catch (error) {
      if (
        version === rosterVersion.current &&
        session === sessionVersion.current
      ) {
        setAdminError(error.message);
      }
    } finally {
      if (
        version === rosterVersion.current &&
        session === sessionVersion.current
      ) {
        setRosterLoading(false);
      }
    }
  }, [
    isAdmin,
    rosterCursor,
    rosterLoading,
    rosterFilters,
  ]);

  /**
   * Refresh all administrator information.
   */
  const refreshAdminData = useCallback(
    async () => {
      if (!isAdmin) return;

      setAdminError("");

      await Promise.all([
        refreshStats(),
        refreshRoster(),
        refreshAudit(),
      ]);
    },
    [
      isAdmin,
      refreshStats,
      refreshRoster,
      refreshAudit,
    ]
  );

  // Poll the guest credential until it is redeemed.
  useVisiblePolling(
    isGuest &&
      guestVisible &&
      guestPass?.status !== "CHECKED_IN",

    POLLING_INTERVALS.GUEST_PASS,

    refreshGuestPass
  );

  // Poll administrator statistics only when needed.
  useVisiblePolling(
    isAdmin && adminVisible,
    POLLING_INTERVALS.STATS,
    refreshStats
  );

  // Poll the audit stream only while the drawer is open.
  useVisiblePolling(
    isAdmin && adminVisible,
    POLLING_INTERVALS.AUDIT_LOG,
    refreshAudit
  );

  /**
   * Debounce roster searches to reduce AWS requests.
   */
  useEffect(() => {
    if (!isAdmin || !adminVisible) return;

    const controller = new AbortController();

    const timer = setTimeout(() => {
      refreshRoster(controller.signal);
    }, 300);

    return () => {
      clearTimeout(timer);

      controller.abort();
    };
  }, [
    isAdmin,
    adminVisible,
    refreshRoster,
  ]);

  /**
   * Retrieve an attendee's signed QR.
   */
  const handleViewQR = useCallback(
    async (passId) => {
      if (!isAdmin) return;

      const version = sessionVersion.current;

      try {
        const result =
          await api.getPassQR(passId);

        if (
          version === sessionVersion.current
        ) {
          setSelectedQR(result);
        }
      } catch (error) {
        if (
          version === sessionVersion.current
        ) {
          setAdminError(error.message);
        }
      }
    },
    [isAdmin]
  );

  /**
   * Issue a new pass through the AWS backend.
   */
  const handleIssuePass = useCallback(
    async () => {
      if (!isAdmin || mutationRef.current) {
        return;
      }

      const version = sessionVersion.current;

      mutationRef.current = true;

      setBusy(true);
      setIssueMessage("");

      try {
        const name = issueForm.name.trim();

        if (!name) {
          throw new Error(
            "Attendee name is required."
          );
        }

        const email = auth.normalizeEmail(
          issueForm.email
        );

        console.log("normalizeEmail:", typeof auth.normalizeEmail);
        console.log("isValidTier:", typeof isValidTier);
        console.log("issuePass:", typeof api.issuePass);

        if (!isValidTier(issueForm.tier)) {
          throw new Error("Invalid pass tier.");
        }

        const result = await api.issuePass({
          ...issueForm,
          name,
          email,
        });

        if (
          version !== sessionVersion.current
        ) {
          return;
        }

        setIssueMessage(
          `Pass issued: ${result.passId}`
        );

        setIssueForm(
          createInitialIssueForm()
        );

        await refreshAdminData();

        return result;
      } catch (error) {
        if (
          version === sessionVersion.current
        ) {
          setIssueMessage(error.message);
        }
      } finally {
        mutationRef.current = false;
        setBusy(false);
      }
    },
    [
      isAdmin,
      issueForm,
      refreshAdminData,
    ]
  );

  /**
   * Reset the local verification interface.
   *
   * This does not reset or redeem a backend pass.
   */
  const resetVerification = useCallback(() => {
    if (mutationRef.current) return;

    setVerification(
      createInitialVerification(gateId)
    );

    setPassInput("");
    setPinInput("");
  }, [gateId]);

  /**
   * Change the selected gate.
   */
  const changeGate = useCallback(
    (newGate) => {
      if (
        !isValidGate(newGate) ||
        mutationRef.current
      ) {
        return;
      }

      setGateId(newGate);

      setVerification(
        createInitialVerification(newGate)
      );

      setPassInput("");
      setPinInput("");
    },
    []
  );

  /**
   * Accept only six numeric PIN characters.
   */
  const updatePinInput = useCallback(
    (value) => {
      setPinInput(
        String(value)
          .replace(/\D/g, "")
          .slice(0, 6)
      );
    },
    []
  );

  /**
   * Verify a manual Pass ID or a signed QR.
   */
  const verifyCredential = useCallback(
    async (credential, source) => {
      if (
        !isAdmin ||
        mutationRef.current
      ) {
        return;
      }

      const value = String(
        credential || ""
      ).trim();

      if (!value) {
        setVerification({
          ...createInitialVerification(gateId),
          phase: "ERROR",
          message: "Enter or scan a credential.",
        });

        return;
      }

      const version = sessionVersion.current;

      mutationRef.current = true;

      setBusy(true);
      setPinInput("");

      try {
        const result =
          source === "qr"
            ? await api.verifyQR(value, gateId)
            : await api.verifyPassId(
                value,
                gateId
              );

        if (
          version !== sessionVersion.current
        ) {
          return;
        }

        const outcome = result.outcome;

        const record = result.pass || result;

        if (
          outcome === "VALID_AWAITING_PIN"
        ) {
          if (
            !result.challengeId ||
            !result.pinExpiresAt
          ) {
            throw new Error(
              "Backend verification challenge is incomplete."
            );
          }

          setVerification({
            phase: outcome,

            passId:
              result.passId ||
              record.passId,

            challengeId: result.challengeId,

            gateId:
              result.gateId || gateId,

            guest: record,

            pinExpiresAt:
              result.pinExpiresAt,

            remainingAttempts:
              result.remainingAttempts ?? null,

            message:
              getVerificationMessage(outcome),

            errorCode: null,
          });
        } else {
          const knownOutcomes = [
            "FORGED",
            "ALREADY_CHECKED_IN",
            "DUPLICATE_BLOCKED",
            "PIN_LOCKED",
            "PIN_EXPIRED",
            "CHALLENGE_IN_PROGRESS",
          ];

          const phase =
            knownOutcomes.includes(outcome)
              ? outcome
              : "ERROR";

          setVerification({
            ...createInitialVerification(gateId),

            phase,

            passId: record.passId || "",

            guest: record,

            message:
              result.message ||
              getVerificationMessage(phase),

            errorCode: phase,
          });
        }

        if (adminVisible) {
          await refreshAdminData();
        }

        return result;
      } catch (error) {
        if (
          version !== sessionVersion.current
        ) {
          return;
        }

        const phase = [
          "FORGED",
          "ALREADY_CHECKED_IN",
          "DUPLICATE_BLOCKED",
          "PIN_LOCKED",
          "PIN_EXPIRED",
          "CHALLENGE_IN_PROGRESS",
        ].includes(error.code)
          ? error.code
          : "ERROR";

        setVerification({
          ...createInitialVerification(gateId),

          phase,

          guest: error.data?.pass ||
            error.data ||
            null,

          message: error.message,

          errorCode: error.code,
        });
      } finally {
        mutationRef.current = false;

        setBusy(false);
      }
    },
    [
      isAdmin,
      gateId,
      adminVisible,
      refreshAdminData,
    ]
  );

  /**
   * Handle manual Pass ID verification.
   */
  const handleVerifyStepOne = useCallback(
    (overrideId) => {
      const value =
        typeof overrideId === "string"
          ? overrideId
          : passInput;

      return verifyCredential(
        value,
        "manual"
      );
    },
    [passInput, verifyCredential]
  );

  /**
   * Handle a successfully decoded camera QR.
   */
  const handleQRDetected = useCallback(
    (payload) => {
      return verifyCredential(payload, "qr");
    },
    [verifyCredential]
  );

  /**
   * Confirm entry using the attendee's PIN.
   */
  const handleVerifyStepTwo = useCallback(
    async () => {
      if (
        !isAdmin ||
        mutationRef.current
      ) {
        return;
      }

      if (
        ![
          "VALID_AWAITING_PIN",
          "INVALID_PIN",
        ].includes(verification.phase)
      ) {
        return;
      }

      if (
        getRemainingSeconds(
          verification.pinExpiresAt
        ) === 0
      ) {
        setVerification((previous) => ({
          ...previous,

          phase: "PIN_EXPIRED",

          message:
            getVerificationMessage(
              "PIN_EXPIRED"
            ),
        }));

        setPinInput("");

        return;
      }

      if (!/^\d{6}$/.test(pinInput)) {
        setVerification((previous) => ({
          ...previous,

          message: "Enter a six-digit PIN.",
        }));

        return;
      }

      const version = sessionVersion.current;

      mutationRef.current = true;

      setBusy(true);

      try {
        const result =
          await api.confirmEntry({
            passId: verification.passId,

            pin: pinInput,

            gateId: verification.gateId,

            challengeId:
              verification.challengeId,
          });

        if (
          version !== sessionVersion.current
        ) {
          return;
        }

        setVerification((previous) => ({
          ...previous,

          phase: "ENTRY_GRANTED",

          guest:
            result.pass ||
            previous.guest,

          pinExpiresAt: null,

          challengeId: "",

          message:
            getVerificationMessage(
              "ENTRY_GRANTED"
            ),

          errorCode: null,
        }));

        setPinInput("");

        if (adminVisible) {
          await refreshAdminData();
        }

        return result;
      } catch (error) {
        if (
          version !== sessionVersion.current
        ) {
          return;
        }

        const knownErrors = [
          "INVALID_PIN",
          "PIN_LOCKED",
          "PIN_EXPIRED",
          "DUPLICATE_BLOCKED",
          "CHALLENGE_MISMATCH",
        ];

        const phase =
          knownErrors.includes(error.code)
            ? error.code
            : "ERROR";

        setVerification((previous) => ({
          ...previous,

          phase,

          message: error.message,

          remainingAttempts:
            error.data?.remainingAttempts ??
            previous.remainingAttempts,

          errorCode: error.code,

          challengeId:
            phase === "INVALID_PIN"
              ? previous.challengeId
              : "",

          pinExpiresAt:
            phase === "INVALID_PIN"
              ? previous.pinExpiresAt
              : null,
        }));

        setPinInput("");

        if (adminVisible) {
          await refreshAdminData();
        }
      } finally {
        mutationRef.current = false;

        setBusy(false);
      }
    },
    [
      isAdmin,
      verification,
      pinInput,
      adminVisible,
      refreshAdminData,
    ]
  );

  /**
   * Request an audited administrator override.
   */
  const handleUnlockPass = useCallback(
    async (passId, reason) => {
      if (!isAdmin || mutationRef.current) {
        return;
      }

      const version = sessionVersion.current;

      mutationRef.current = true;

      setBusy(true);

      try {
        const result = await api.unlockPass(
          passId,
          reason
        );

        if (
          version === sessionVersion.current
        ) {
          await refreshAdminData();
        }

        return result;
      } catch (error) {
        if (
          version === sessionVersion.current
        ) {
          setAdminError(error.message);
        }

        throw error;
      } finally {
        mutationRef.current = false;

        setBusy(false);
      }
    },
    [isAdmin, refreshAdminData]
  );

  // Expose state and operations to React components.
  return {
    user,
    isAdmin,
    isGuest,
    authLoading,
    authError,
    login,
    completeLogin,
    logout,

    guestPass,
    guestError,
    guestPinSeconds,
    refreshGuestPass,

    passes,
    stats,
    auditLog,
    adminError,
    refreshAdminData,

    rosterFilters,
    setRosterFilters,
    rosterLoading,
    rosterCursor,
    loadMorePasses,

    selectedQR,
    setSelectedQR,
    handleViewQR,

    issueForm,
    setIssueForm,
    issueMessage,
    handleIssuePass,

    gateId,
    changeGate,

    passInput,
    setPassInput,

    pinInput,
    setPinInput: updatePinInput,

    verification,

    verificationPhase:
      verification.phase,

    verifiedRecord:
      verification.guest,

    statusMessage:
      verification.message,

    remainingSeconds,
    busy,

    resetVerification,
    handleVerifyStepOne,
    handleVerifyStepTwo,
    handleQRDetected,
    handleUnlockPass,
  };
}

export default useGatePass;