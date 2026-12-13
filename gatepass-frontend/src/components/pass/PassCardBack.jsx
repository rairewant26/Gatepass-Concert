/**
 * GatePass 2FA — Private PIN credential face.
 *
 * Displays the guest's temporary six-digit PIN
 * only during an active verification challenge.
 *
 * Expired, locked and redeemed credentials
 * never display a usable PIN.
 */

import React from "react";

import {
  Fingerprint,
  Timer,
  Lock,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";

import ConcertPhoto
  from "../common/ConcertPhoto.jsx";

import {
  CONCERT_INFO,
  PIN_STATUS_MESSAGES,
  getTierLabel,
} from "../../data/uiContent.js";

import {
  formatCountdown,
  formatDateTime,
} from "../../utils/time.js";

/**
 * Determine the current PIN presentation state.
 */
function getPinState(pass, seconds) {
  if (pass.status === "CHECKED_IN") {
    return "USED";
  }

  if (pass.status !== "INVITED") {
    return "UNAVAILABLE";
  }

  if (pass.pinStatus === "READY") {
    if (seconds <= 0) {
      return "EXPIRED";
    }

    if (
      typeof pass.pin !== "string" ||
      !/^\d{6}$/.test(pass.pin)
    ) {
      return "UNAVAILABLE";
    }

    return "READY";
  }

  return (
    pass.pinStatus ||
    "WAITING_FOR_SCAN"
  );
}

/**
 * Select the icon for the current PIN state.
 */
function PinStatusIcon({ status }) {
  switch (status) {
    case "READY":
      return (
        <ShieldCheck
          size={28}
          className="text-[#D4AF37]"
        />
      );

    case "EXPIRED":
      return (
        <Timer
          size={28}
          className="text-amber-500"
        />
      );

    case "LOCKED":
      return (
        <AlertTriangle
          size={28}
          className="text-red-500"
        />
      );

    case "USED":
      return (
        <Lock
          size={28}
          className="text-emerald-500"
        />
      );

    default:
      return (
        <Fingerprint
          size={28}
          className="text-[#D4AF37]"
        />
      );
  }
}

/**
 * Render the private reverse face of the credential.
 */
export function PassCardBack({
  pass,
  seconds = 0,
  flipped = false,
}) {
  // Determine whether the current PIN is usable.
  const status =
    getPinState(pass, seconds);

  const ready =
    status === "READY";

  const redeemed =
    status === "USED";

  const expiringSoon =
    ready && seconds <= 20;

  // Only render the PIN text when the back face is visible.
  const displayedPin =
    ready && flipped
      ? `${pass.pin.slice(0, 3)} ${pass.pin.slice(3)}`
      : "• • • • • •";

  // Obtain a readable explanation of the current state.
  const statusMessage =
    PIN_STATUS_MESSAGES[status] ||
    "Your verification PIN is currently unavailable.";

  return (
    <div
      aria-hidden={!flipped}
      style={{
        backfaceVisibility: "hidden",

        WebkitBackfaceVisibility: "hidden",

        transform:
          "rotateY(180deg) translateZ(1px)",
      }}
      className="
        absolute inset-0
        bg-[#101010]
        border border-[#D4AF37]/80
        shadow-[0_30px_80px_rgba(0,0,0,0.92)]
        overflow-hidden
        flex flex-col justify-between
        p-6
      "
    >

      {/* ==============================
          FULL MOON CONCERT BACKGROUND
          ============================== */}

      <ConcertPhoto
        assetKey="fullMoonStage"
        className="
          absolute inset-0
          w-full h-full
          object-cover opacity-60
        "
      />

      {/* Dark background overlay */}
      <div
        className="
          absolute inset-0
          bg-gradient-to-b
          from-black/80
          via-[#101010]/65
          to-black/95
        "
      />

      {/* ==============================
          VERIFICATION KEY HEADER
          ============================== */}

      <div
        className="
          relative z-10
          flex items-center
          justify-between gap-2
          border-b border-[#8C7130]/45
          pb-4
          text-[#D4AF37]
          font-mono text-[10px]
          tracking-widest
        "
      >
        <span>
          2FA SPOT VERIFICATION KEY
        </span>

        <Fingerprint size={16} />
      </div>

      {/* ==============================
          PRIVATE PIN DISPLAY
          ============================== */}

      <div
        className="
          relative z-10
          my-auto text-center
          space-y-4
        "
      >

        {/* Current security state icon */}
        <div className="flex justify-center">
          <PinStatusIcon status={status} />
        </div>

        <span
          className="
            block font-mono
            text-[10px]
            tracking-widest
            text-[#F5F1E8]/75
          "
        >
          PERSONAL 6-DIGIT GATE PIN
        </span>

        {/* PIN or masked placeholder */}
        <div
          className={`
            py-4 px-3
            border bg-black/90
            font-mono text-2xl
            sm:text-3xl
            font-bold tracking-widest
            ${
              expiringSoon
                ? "border-red-500/70 text-red-400"
                : "border-[#D4AF37]/70 text-[#F2D88A]"
            }
          `}
        >
          {displayedPin}
        </div>

        {/* Explain the current PIN state. */}
        <p
          role="status"
          className="
            text-xs leading-relaxed
            text-[#F5F1E8]/75
          "
        >
          {statusMessage}
        </p>

        {/* ==============================
            ACTIVE PIN EXPIRY COUNTDOWN
            ============================== */}

        {ready && (
          <div className="space-y-3">

            <div
              className={`
                flex items-center
                justify-center gap-2
                font-mono text-sm
                ${
                  expiringSoon
                    ? "text-red-400"
                    : "text-[#D4AF37]"
                }
              `}
            >
              <Timer size={15} />

              {formatCountdown(seconds)}

              <span className="text-[10px]">
                REMAINING
              </span>
            </div>

            {/* Remaining PIN lifetime */}
            <div
              className="
                h-1 w-full
                bg-[#8C7130]/25
                overflow-hidden
              "
            >
              <div
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(
                      100,
                      (seconds / 120) * 100
                    )
                  )}%`,
                }}
                className={`
                  h-full
                  transition-[width]
                  duration-1000
                  ${
                    expiringSoon
                      ? "bg-red-500"
                      : "bg-[#D4AF37]"
                  }
                `}
              />
            </div>

            <p
              className="
                font-mono text-[9px]
                tracking-wider
                text-[#8C7130]
              "
            >
              SHARE ONLY WITH AUTHORIZED GATE STAFF
            </p>
          </div>
        )}

        {/* ==============================
            PERMANENT REDEMPTION LOCK
            ============================== */}

        {redeemed && (
          <div
            className="
              p-3
              border border-emerald-500/40
              bg-emerald-500/10
              space-y-2
            "
          >
            <span
              className="
                block font-mono text-[10px]
                tracking-widest
                text-emerald-400
              "
            >
              ENTRY COMPLETED · 1/1 USED
            </span>

            {pass.checkedInAt && (
              <p
                className="
                  text-[10px]
                  text-[#F5F1E8]/75
                "
              >
                {formatDateTime(
                  pass.checkedInAt
                )}
              </p>
            )}

            {pass.checkedInGate && (
              <p
                className="
                  font-mono text-[10px]
                  text-[#D4AF37]
                "
              >
                {pass.checkedInGate}
              </p>
            )}
          </div>
        )}
      </div>

      {/* ==============================
          CONCERT CREDENTIAL METADATA
          ============================== */}

      <div
        className="
          relative z-10
          border-t border-[#8C7130]/40
          pt-4 space-y-2
          font-mono text-[10px]
          text-[#F5F1E8]/75
        "
      >
        <p>
          CATEGORY · {getTierLabel(pass.tier)}
        </p>

        <p>
          DATE · {
            CONCERT_INFO.displayDate ||
            CONCERT_INFO.date
          }
        </p>

        <p
          className="
            text-[9px]
            tracking-wider
            text-[#8C7130]
          "
        >
          SINGLE-ENTRY · SERVER-VALIDATED
        </p>
      </div>
    </div>
  );
}

export default PassCardBack;