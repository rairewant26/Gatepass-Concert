/**
 * GatePass 2FA — Concert information and entry protocol.
 *
 * Displays event details and explains the
 * mandatory two-step verification process.
 */

import React from "react";

import {
  ShieldCheck,
} from "lucide-react";

import CinematicReveal
  from "../common/CinematicReveal.jsx";

import {
  CONCERT_INFO,
  PASS_TIERS,
  GATES,
} from "../../data/uiContent.js";

// Generate the event information cards.
const EVENT_DETAILS = [
  {
    label: "ARTIST",
    value: CONCERT_INFO.artist,
    sub: "XO / Republic Records",
  },

  {
    label: "CONCERT TITLE",
    value: CONCERT_INFO.title,
    sub: "Global Stadium Experience",
  },

  {
    label: "VENUE",
    value: CONCERT_INFO.venue,
    sub: "Navi Mumbai · Concourse West",
  },

  {
    label: "CONCERT DATE",
    value: CONCERT_INFO.date,
    sub: `Demo schedule · ${CONCERT_INFO.time}`,
  },

  {
    label: "ENTRY GATE",
    value: GATES.join(" / "),
    sub: "Dedicated 2FA Fast-Track Turnstile",
  },

  {
    label: "PASS CATEGORY",
    value: PASS_TIERS.join(" / "),
    sub: "1/1 Single-Entry Cryptographic Lock",
  },
];

/**
 * Render the concert briefing and entry instructions.
 */
export function ConcertInfoSection({
  isDark,
}) {
  return (
    <section
      id="concert-info"
      className="
        relative z-10
        scroll-mt-28 md:scroll-mt-20
        py-24 sm:py-32
        px-4 sm:px-8
        max-w-6xl mx-auto
        border-t border-[#8C7130]/25
      "
    >
      <CinematicReveal>

        {/* Section heading */}
        <div
          className="
            flex flex-col md:flex-row
            md:items-end justify-between
            gap-6 mb-14
          "
        >
          <div>
            <span
              className="
                font-mono text-xs
                tracking-[0.3em] uppercase
                text-[#D4AF37]
              "
            >
              01 // THE BRIEFING
            </span>

            <h2
              style={{
                fontFamily:
                  "'Cormorant Garamond', Georgia, serif",
              }}
              className={`
                text-4xl sm:text-6xl
                font-semibold mt-2
                ${
                  isDark
                    ? "text-[#F5F1E8]"
                    : "text-[#14110E]"
                }
              `}
            >
              Concert & Entry Protocol
            </h2>
          </div>

          <p
            className={`
              text-sm max-w-md leading-relaxed
              ${
                isDark
                  ? "text-[#F5F1E8]/70"
                  : "text-[#14110E]/70"
              }
            `}
          >
            Every credential is cryptographically signed
            and restricted to a single successful check-in.
            Copied QR codes still require the guest PIN;
            redeemed passes are rejected.
          </p>
        </div>

        {/* Event information grid */}
        <div
          className={`
            grid grid-cols-1
            sm:grid-cols-2 lg:grid-cols-3
            border-t border-l
            border-[#8C7130]/35
            backdrop-blur-sm
            ${
              isDark
                ? "bg-[#101010]/75"
                : "bg-[#F3ECE0]/85"
            }
          `}
        >
          {EVENT_DETAILS.map((item) => (
            <div
              key={item.label}
              className="
                p-6 sm:p-8
                border-r border-b
                border-[#8C7130]/35
                hover:bg-[#D4AF37]/5
                transition-colors
              "
            >
              <span
                className="
                  block font-mono
                  text-[10px]
                  tracking-[0.25em]
                  uppercase text-[#8C7130]
                  mb-3
                "
              >
                {item.label}
              </span>

              <div
                style={{
                  fontFamily:
                    "'Space Grotesk', sans-serif",
                }}
                className={`
                  text-xl font-semibold
                  ${
                    isDark
                      ? "text-[#F5F1E8]"
                      : "text-[#14110E]"
                  }
                `}
              >
                {item.value}
              </div>

              <div
                className="
                  font-mono text-[11px]
                  text-[#D4AF37] mt-1
                "
              >
                {item.sub}
              </div>
            </div>
          ))}
        </div>

        {/* Mandatory verification instructions */}
        <div
          className={`
            mt-6 p-6
            border border-[#8C7130]/35
            flex flex-col md:flex-row
            items-start md:items-center
            justify-between gap-4
            ${
              isDark
                ? "bg-[#101010]/85"
                : "bg-[#F3ECE0]/90"
            }
          `}
        >
          <div className="flex items-start gap-3.5">
            <ShieldCheck
              className="
                w-5 h-5 text-[#D4AF37]
                shrink-0 mt-0.5
              "
            />

            <div>
              <span
                className="
                  font-mono text-[11px]
                  tracking-[0.24em]
                  uppercase text-[#D4AF37]
                  block
                "
              >
                MANDATORY 2-STEP ENTRY INSTRUCTIONS
              </span>

              <p
                className={`
                  text-xs sm:text-sm
                  mt-1 leading-relaxed
                  ${
                    isDark
                      ? "text-[#F5F1E8]/75"
                      : "text-[#14110E]/80"
                  }
                `}
              >
                1. Present your signed QR credential at
                the gate scanner.

                &nbsp;

                2. Flip your Digital Pass to read out
                your personal 6-digit spot PIN.
                Once verified, your pass locks
                permanently.
              </p>
            </div>
          </div>

          <span
            className="
              font-mono text-[10px]
              tracking-[0.22em] uppercase
              px-3 py-1.5
              border border-[#D4AF37]/50
              text-[#D4AF37] shrink-0
            "
          >
            AWS DYNAMODB ATOMIC LOCK
          </span>
        </div>
      </CinematicReveal>
    </section>
  );
}

export default ConcertInfoSection;