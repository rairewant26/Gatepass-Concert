/**
 * GatePass 2FA — Front face of the digital credential.
 *
 * Displays the attendee's identity, pass category,
 * backend-signed QR code and redemption status.
 */

import React from "react";

import {
  Lock,
  Unlock,
} from "lucide-react";

import ConcertPhoto
  from "../common/ConcertPhoto.jsx";

import LuxuryGoldQR
  from "../common/LuxuryGoldQR.jsx";

import {
  CONCERT_INFO,
} from "../../data/uiContent.js";

/**
 * Render the front face of the concert pass.
 */
export function PassCardFront({
  pass,
  cardTilt,
  flipped = false,
}) {
  // Read the authoritative redemption status.
  const redeemed =
    pass.status === "CHECKED_IN";

  const active =
    pass.status === "INVITED";

  // Use the backend's recorded gate when available.
  const entryGate =
    pass.checkedInGate ||
    pass.gateId ||
    "GATE 01 / 02";

  return (
    <div
      aria-hidden={flipped}
      style={{
        backfaceVisibility: "hidden",

        WebkitBackfaceVisibility: "hidden",

        transform: "translateZ(1px)",
      }}
      className="
        absolute inset-0
        bg-[#050505]
        border border-[#D4AF37]/80
        shadow-[0_30px_80px_rgba(0,0,0,0.92)]
        overflow-hidden
        flex flex-col justify-between
        p-6
      "
    >

      {/* ==============================
          LANYARD SLOT PUNCH
          ============================== */}

      <div
        className="
          relative z-10
          mx-auto w-14 h-2.5
          rounded-full
          bg-[#1C1915]
          border border-[#D4AF37]/80
          mb-2
        "
      />

      {/* ==============================
          CONCERT PORTRAIT BACKGROUND
          ============================== */}

      <ConcertPhoto
        assetKey="xoHandSign"
        objectPosition="52% 20%"
        className="
          absolute inset-0
          w-full h-full
          object-cover opacity-85
        "
      />

      {/* Dark overlay improves text readability. */}
      <div
        className="
          absolute inset-0
          bg-gradient-to-b
          from-[#050505]/70
          via-[#050505]/30
          to-[#050505]/95
        "
      />

      {/* ==============================
          CURSOR-RESPONSIVE GOLD GLARE
          ============================== */}

      <div
        aria-hidden="true"
        style={{
          background: `
            radial-gradient(
              circle at
              ${cardTilt.glareX}%
              ${cardTilt.glareY}%,
              rgba(242,216,138,0.24),
              transparent 62%
            )
          `,
        }}
        className="
          absolute inset-0
          pointer-events-none
        "
      />

      {/* Animated metallic light sweep */}
      <div
        aria-hidden="true"
        style={{
          animation:
            "sweepSheen 6s ease-in-out infinite",
        }}
        className="
          absolute inset-y-0
          w-24
          bg-gradient-to-r
          from-transparent
          via-[#F2D88A]/15
          to-transparent
          pointer-events-none
          motion-reduce:hidden
        "
      />

      {/* ==============================
          CONCERT BRANDING AND CATEGORY
          ============================== */}

      <div
        className="
          relative z-10
          flex items-start
          justify-between gap-2
          border-b border-[#8C7130]/50
          pb-3.5
        "
      >
        <div>
          <span
            className="
              block font-mono text-[9px]
              tracking-[0.28em]
              uppercase text-[#D4AF37]
            "
          >
            AFTER HOURS TIL DAWN
          </span>

          <h3
            style={{
              fontFamily:
                "'Cormorant Garamond', Georgia, serif",
            }}
            className="
              text-2xl font-bold
              tracking-wide
              text-[#F5F1E8]
              mt-0.5
            "
          >
            THE WEEKND
          </h3>
        </div>

        {/* Backend-assigned pass category */}
        <span
          style={{
            fontFamily:
              "'Bebas Neue', sans-serif",
          }}
          className="
            text-xl sm:text-2xl
            tracking-widest
            text-[#F2D88A]
            border border-[#D4AF37]/70
            px-2.5 py-0.5
            bg-[#050505]/70
          "
        >
          {pass.tier}
        </span>
      </div>

      {/* ==============================
          REAL SIGNED QR CREDENTIAL
          ============================== */}

      <div
        className="
          relative z-10 my-auto
          flex flex-col items-center
        "
      >
        <LuxuryGoldQR
          value={
            active
              ? pass.qrPayload
              : null
          }
          size={160}
          locked={redeemed}
        />

        {/* Unique backend-issued Pass ID */}
        <span
          className="
            font-mono text-[11px]
            tracking-[0.24em]
            text-[#F2D88A]
            mt-3 px-2.5 py-0.5
            bg-[#050505]/80
            text-center break-all
          "
        >
          {pass.passId}
        </span>
      </div>

      {/* ==============================
          ATTENDEE INFORMATION
          ============================== */}

      <div
        className="
          relative z-10
          space-y-2.5 pt-3.5
          border-t border-[#8C7130]/50
        "
      >
        <div
          className="
            flex items-end
            justify-between gap-3
          "
        >

          {/* Attendee name */}
          <div className="min-w-0">
            <span
              className="
                block font-mono text-[9px]
                tracking-[0.24em]
                uppercase text-[#8C7130]
              "
            >
              PASS HOLDER
            </span>

            <span
              style={{
                fontFamily:
                  "'Space Grotesk', sans-serif",
              }}
              className="
                block text-base
                font-semibold
                text-[#F5F1E8]
                truncate
              "
              title={pass.name}
            >
              {pass.name}
            </span>
          </div>

          {/* Gate information */}
          <div className="text-right shrink-0">
            <span
              className="
                block font-mono text-[9px]
                tracking-[0.24em]
                uppercase text-[#8C7130]
              "
            >
              ENTRY GATE
            </span>

            <span
              className="
                font-mono text-xs
                text-[#F2D88A]
              "
            >
              {entryGate}
            </span>
          </div>
        </div>

        {/* ==============================
            VENUE AND REDEMPTION STATUS
            ============================== */}

        <div
          className="
            flex flex-wrap
            items-center justify-between
            gap-2 pt-2
            border-t border-[#8C7130]/25
            font-mono text-[10px]
          "
        >
          <span className="text-[#F5F1E8]/75">
            {CONCERT_INFO.venue}
          </span>

          <span
            className={`
              inline-flex items-center
              gap-1 font-bold
              ${
                active
                  ? "text-[#F2D88A]"
                  : "text-red-400"
              }
            `}
          >
            {active ? (
              <>
                <Unlock className="w-3 h-3" />

                ACTIVE · 0/1 USED
              </>
            ) : redeemed ? (
              <>
                <Lock className="w-3 h-3" />

                REDEEMED · 1/1 USED
              </>
            ) : (
              <>
                <Lock className="w-3 h-3" />

                UNAVAILABLE
              </>
            )}
          </span>
        </div>
      </div>
    </div>
  );
}

export default PassCardFront;