/**
 * GatePass 2FA — PIN authorization terminal.
 *
 * Displays verification outcomes, guest information,
 * PIN expiry, remaining attempts and entry authorization.
 *
 * The administrator never receives the guest's PIN
 * directly from the backend.
 */

import React from "react";

import {
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  Lock,
  KeyRound,
  Timer,
  CheckCircle2,
  AlertTriangle,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import MagneticButton
  from "../common/MagneticButton.jsx";

import {
  formatCountdown,
  formatDateTime,
} from "../../utils/time.js";

import {
  getTierLabel,
  getVerificationMessage,
} from "../../data/uiContent.js";

/**
 * Presentation configuration for verification outcomes.
 *
 * These values control appearance only.
 * They do not determine whether entry is authorized.
 */
const OUTCOME_STYLES = {
  IDLE: {
    title: "AWAITING CREDENTIAL",
    icon: Lock,
    color: "text-[#8C7130]",
    border: "border-[#8C7130]/35",
    background: "bg-[#D4AF37]/5",
  },

  VALID_AWAITING_PIN: {
    title: "CREDENTIAL VERIFIED",
    icon: ShieldCheck,
    color: "text-[#D4AF37]",
    border: "border-[#D4AF37]/50",
    background: "bg-[#D4AF37]/10",
  },

  ENTRY_GRANTED: {
    title: "ENTRY GRANTED",
    icon: CheckCircle2,
    color: "text-emerald-500",
    border: "border-emerald-500/50",
    background: "bg-emerald-500/10",
  },

  FORGED: {
    title: "INVALID CREDENTIAL",
    icon: ShieldX,
    color: "text-red-500",
    border: "border-red-500/50",
    background: "bg-red-500/10",
  },

  ALREADY_CHECKED_IN: {
    title: "ALREADY CHECKED IN",
    icon: Lock,
    color: "text-amber-500",
    border: "border-amber-500/50",
    background: "bg-amber-500/10",
  },

  DUPLICATE_BLOCKED: {
    title: "DUPLICATE BLOCKED",
    icon: ShieldAlert,
    color: "text-red-500",
    border: "border-red-500/50",
    background: "bg-red-500/10",
  },

  INVALID_PIN: {
    title: "INCORRECT PIN",
    icon: AlertTriangle,
    color: "text-amber-500",
    border: "border-amber-500/50",
    background: "bg-amber-500/10",
  },

  PIN_LOCKED: {
    title: "CREDENTIAL LOCKED",
    icon: Lock,
    color: "text-red-500",
    border: "border-red-500/50",
    background: "bg-red-500/10",
  },

  PIN_EXPIRED: {
    title: "PIN EXPIRED",
    icon: Timer,
    color: "text-amber-500",
    border: "border-amber-500/50",
    background: "bg-amber-500/10",
  },

  CHALLENGE_IN_PROGRESS: {
    title: "VERIFICATION IN PROGRESS",
    icon: Timer,
    color: "text-amber-500",
    border: "border-amber-500/50",
    background: "bg-amber-500/10",
  },

  CHALLENGE_MISMATCH: {
    title: "CHALLENGE INVALID",
    icon: ShieldAlert,
    color: "text-red-500",
    border: "border-red-500/50",
    background: "bg-red-500/10",
  },

  ERROR: {
    title: "VERIFICATION ERROR",
    icon: AlertTriangle,
    color: "text-red-500",
    border: "border-red-500/50",
    background: "bg-red-500/10",
  },
};

/**
 * Display a readable attendee information field.
 */
function CredentialField({
  label,
  value,
  isDark,
}) {
  return (
    <div className="min-w-0">
      <span
        className="
          block font-mono
          text-[10px]
          tracking-widest
          text-[#8C7130]
          mb-1
        "
      >
        {label}
      </span>

      <span
        className={`
          block text-sm font-medium
          break-words
          ${
            isDark
              ? "text-[#F5F1E8]"
              : "text-[#14110E]"
          }
        `}
      >
        {value ?? "—"}
      </span>
    </div>
  );
}

/**
 * Render the current verification outcome.
 */
function VerificationStatus({
  phase,
  message,
}) {
  const config =
    OUTCOME_STYLES[phase] ||
    OUTCOME_STYLES.ERROR;

  const Icon = config.icon;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`
        p-5 border
        flex items-start gap-4
        ${config.border}
        ${config.background}
      `}
    >
      <Icon
        className={`
          w-8 h-8 shrink-0
          ${config.color}
        `}
      />

      <div>
        <h4
          className={`
            font-mono text-xs
            font-semibold tracking-widest
            ${config.color}
          `}
        >
          {config.title}
        </h4>

        <p
          className={`
            mt-2 text-xs
            leading-relaxed
            ${config.color}
          `}
        >
          {message ||
            getVerificationMessage(phase)}
        </p>
      </div>
    </div>
  );
}

/**
 * Render the attendee details returned by AWS.
 */
function VerifiedGuestDetails({
  guest,
  verification,
  phase,
  isDark,
}) {
  if (!guest?.passId && !verification.passId) {
    return null;
  }

  // Handle check-in metadata when supplied by AWS.
  const checkedInAt =
    guest?.checkedInAt ||
    guest?.originalCheckedInAt ||
    null;

  const checkedInGate =
    guest?.checkedInGate ||
    guest?.originalGateId ||
    guest?.gateId ||
    null;

  const redeemed = [
    "ENTRY_GRANTED",
    "ALREADY_CHECKED_IN",
    "DUPLICATE_BLOCKED",
  ].includes(phase);

  return (
    <div
      className={`
        mt-5 p-5
        border border-[#8C7130]/35
        ${
          isDark
            ? "bg-[#050505]/70"
            : "bg-[#FAF6EE]/80"
        }
      `}
    >
      <span
        className="
          block font-mono
          text-[10px]
          tracking-[0.25em]
          text-[#D4AF37]
          mb-5
        "
      >
        ATTENDEE RECORD
      </span>

      <div className="grid grid-cols-2 gap-5">
        <CredentialField
          label="ATTENDEE"
          value={guest?.name}
          isDark={isDark}
        />

        <CredentialField
          label="PASS ID"
          value={
            guest?.passId ||
            verification.passId
          }
          isDark={isDark}
        />

        <CredentialField
          label="PASS CATEGORY"
          value={
            guest?.tier
              ? getTierLabel(guest.tier)
              : "—"
          }
          isDark={isDark}
        />

        <CredentialField
          label="ENTRY STATUS"
          value={
            redeemed
              ? "REDEEMED · 1/1"
              : guest?.status || "—"
          }
          isDark={isDark}
        />

        {/* Show original check-in information when available. */}
        {redeemed && checkedInAt && (
          <CredentialField
            label="CHECK-IN TIME"
            value={formatDateTime(checkedInAt)}
            isDark={isDark}
          />
        )}

        {redeemed && checkedInGate && (
          <CredentialField
            label="CHECK-IN GATE"
            value={checkedInGate}
            isDark={isDark}
          />
        )}
      </div>
    </div>
  );
}

/**
 * Render the second stage of gate verification.
 */
export function AuthorizationPanel({
  isDark,
  gatePass,
}) {
  const {
    verification,
    verifiedRecord,
    pinInput,
    setPinInput,
    remainingSeconds,
    busy,
    handleVerifyStepTwo,
    resetVerification,
  } = gatePass;

  const awaitingPin = [
    "VALID_AWAITING_PIN",
    "INVALID_PIN",
  ].includes(verification.phase);

  // Treat an elapsed challenge as expired in the UI.
  const expired =
    awaitingPin &&
    remainingSeconds <= 0;

  const phase = expired
    ? "PIN_EXPIRED"
    : verification.phase;

  const canConfirm =
    awaitingPin &&
    !expired &&
    !busy &&
    /^\d{6}$/.test(pinInput);

  // Only the backend can grant entry.
  const entryGranted =
    phase === "ENTRY_GRANTED";

  /**
   * Submit the PIN for server-side verification.
   */
  function handlePinSubmit(event) {
    event.preventDefault();

    if (!canConfirm) return;

    void handleVerifyStepTwo();
  }

  const panelClass = isDark
    ? "bg-[#101010]/90 text-[#F5F1E8]"
    : "bg-[#F3ECE0]/95 text-[#14110E]";

  const mutedClass = isDark
    ? "text-[#F5F1E8]/60"
    : "text-[#14110E]/65";

  return (
    <div
      className={`
        lg:col-span-6
        relative overflow-hidden
        border border-[#8C7130]/45
        backdrop-blur-md
        p-6 sm:p-8
        ${panelClass}
      `}
    >

      {/* Metallic top border */}
      <div
        className="
          absolute top-0 left-0 right-0
          h-[2px]
          bg-gradient-to-r
          from-transparent
          via-[#D4AF37]
          to-transparent
        "
      />

      {/* Authorization heading */}
      <div
        className="
          flex items-center
          justify-between gap-4
          mb-6
        "
      >
        <div className="flex items-center gap-3">
          <KeyRound
            className="
              w-6 h-6
              text-[#D4AF37]
            "
          />

          <div>
            <span
              className="
                block font-mono
                text-[10px]
                tracking-[0.25em]
                text-[#8C7130]
              "
            >
              STEP 02
            </span>

            <h3
              className="
                text-lg font-semibold
                tracking-wide
              "
            >
              Entry Authorization
            </h3>
          </div>
        </div>

        <Lock
          size={18}
          className={
            entryGranted
              ? "text-emerald-500"
              : "text-[#8C7130]"
          }
        />
      </div>

      {/* Current verification outcome */}
      <VerificationStatus
        phase={phase}
        message={
          expired
            ? getVerificationMessage("PIN_EXPIRED")
            : verification.message
        }
      />

      {/* Guest details returned by the backend */}
      <VerifiedGuestDetails
        guest={verifiedRecord}
        verification={verification}
        phase={phase}
        isDark={isDark}
      />

      {/* PIN confirmation interface */}
      {awaitingPin && !expired ? (
        <form
          onSubmit={handlePinSubmit}
          className="mt-6"
        >

          {/* Countdown and remaining attempts */}
          <div
            className="
              flex flex-wrap
              items-center justify-between
              gap-3 mb-5
            "
          >
            <div
              className={`
                inline-flex items-center gap-2
                font-mono text-sm
                ${
                  remainingSeconds <= 20
                    ? "text-red-500"
                    : "text-[#D4AF37]"
                }
              `}
            >
              <Timer size={17} />

              {formatCountdown(remainingSeconds)}
            </div>

            {verification.remainingAttempts !== null && (
              <span
                className="
                  font-mono text-[10px]
                  tracking-wider
                  text-[#8C7130]
                "
              >
                ATTEMPTS LEFT:{" "}
                {verification.remainingAttempts}
              </span>
            )}
          </div>

          {/* PIN expiry progress bar */}
          <div
            className="
              h-1 mb-6
              bg-[#8C7130]/20
              overflow-hidden
            "
          >
            <div
              style={{
                width: `${Math.min(
                  100,
                  (remainingSeconds / 120) * 100
                )}%`,
              }}
              className={`
                h-full
                transition-[width]
                duration-1000
                ${
                  remainingSeconds <= 20
                    ? "bg-red-500"
                    : "bg-[#D4AF37]"
                }
              `}
            />
          </div>

          {/* PIN input */}
          <label
            htmlFor="guest-authorization-pin"
            className="
              block font-mono
              text-[10px]
              tracking-widest
              text-[#8C7130]
              mb-3
            "
          >
            ATTENDEE'S PRIVATE 6-DIGIT PIN
          </label>

          <input
            id="guest-authorization-pin"
            type="password"
            inputMode="numeric"
            autoComplete="off"
            maxLength={6}
            value={pinInput}
            disabled={busy}
            onChange={(event) =>
              setPinInput(event.target.value)
            }
            placeholder="••••••"
            className={`
              w-full py-5 px-4
              border border-[#8C7130]/45
              text-center font-mono
              text-2xl sm:text-3xl
              tracking-[0.4em]
              outline-none
              focus:border-[#D4AF37]
              disabled:opacity-50
              ${
                isDark
                  ? "bg-[#050505] text-[#F5F1E8]"
                  : "bg-[#FAF6EE] text-[#14110E]"
              }
            `}
          />

          <p
            className={`
              mt-3 text-xs
              leading-relaxed
              ${mutedClass}
            `}
          >
            Ask the attendee to flip their personal
            Digital Pass and provide the temporary
            PIN displayed on their device.
          </p>

          {/* Final authorization request */}
          <MagneticButton
            type="submit"
            disabled={!canConfirm}
            className="
              mt-5 w-full py-4
              bg-[#D4AF37]
              hover:bg-[#F2D88A]
              text-[#050505]
              font-mono text-xs
              font-bold tracking-widest
              flex items-center justify-center gap-2
            "
          >
            {busy ? (
              <LoaderCircle
                size={17}
                className="animate-spin"
              />
            ) : (
              <ShieldCheck size={17} />
            )}

            {busy
              ? "AUTHORIZING..."
              : "AUTHORIZE ENTRY"}
          </MagneticButton>
        </form>
      ) : entryGranted ? (
        /* Successful backend-confirmed redemption */
        <div
          className="
            mt-6 p-7
            border border-emerald-500/40
            bg-emerald-500/5
            text-center
          "
        >
          <CheckCircle2
            className="
              w-14 h-14 mx-auto
              text-emerald-500
            "
          />

          <h4
            className="
              mt-4 font-mono
              text-sm font-semibold
              tracking-[0.2em]
              text-emerald-500
            "
          >
            ACCESS AUTHORIZED
          </h4>

          <p
            className={`
              mt-3 text-xs
              leading-relaxed
              ${mutedClass}
            `}
          >
            The backend has confirmed entry.
            This credential has been redeemed
            and cannot authorize another entry.
          </p>

          <span
            className="
              mt-5 inline-flex
              items-center gap-2
              border border-emerald-500/40
              px-3 py-2
              font-mono text-[10px]
              tracking-widest
              text-emerald-500
            "
          >
            <Lock size={13} />

            SINGLE ENTRY LOCK · 1/1
          </span>
        </div>
      ) : (
        /* Waiting, rejected or expired verification state */
        <div
          className="
            mt-6 min-h-[210px]
            border border-dashed
            border-[#8C7130]/30
            flex flex-col
            items-center justify-center
            text-center p-6
          "
        >
          <Lock
            className="
              w-10 h-10
              text-[#8C7130]/60
            "
          />

          <span
            className="
              mt-4 font-mono text-xs
              tracking-widest
              text-[#8C7130]
            "
          >
            PIN TERMINAL LOCKED
          </span>

          <p
            className={`
              mt-2 text-xs
              max-w-xs leading-relaxed
              ${mutedClass}
            `}
          >
            {phase === "PIN_LOCKED"
              ? "An authorized administrator must review and unlock this unused credential."
              : phase === "PIN_EXPIRED"
                ? "Reset the terminal and scan the credential again to request a new PIN."
                : "A valid credential and active verification challenge are required before PIN authorization."}
          </p>
        </div>
      )}

      {/* Prepare the terminal for another attendee */}
      {phase !== "IDLE" && (
        <button
          type="button"
          disabled={busy}
          onClick={resetVerification}
          className="
            mt-5 w-full py-3
            border border-[#8C7130]/45
            hover:border-[#D4AF37]
            text-[#D4AF37]
            font-mono text-[11px]
            tracking-widest
            flex items-center justify-center gap-2
            disabled:opacity-50
            transition
          "
        >
          <RefreshCw size={14} />

          {entryGranted
            ? "VERIFY NEXT ATTENDEE"
            : "RESET VERIFICATION"}
        </button>
      )}

      {/* Backend security information */}
      <div
        className="
          mt-6 pt-4
          border-t border-[#8C7130]/25
          flex items-start gap-2
        "
      >
        <ShieldCheck
          size={16}
          className="
            text-[#D4AF37]
            shrink-0
          "
        />

        <p
          className={`
            text-[11px]
            leading-relaxed
            ${mutedClass}
          `}
        >
          PIN validation, attempt limits and
          single-entry redemption are enforced
          by AWS Lambda and DynamoDB.
          The browser cannot authorize entry
          independently.
        </p>
      </div>
    </div>
  );
}

export default AuthorizationPanel;