/**
 * GatePass 2FA — Administrator verification terminal.
 *
 * Restricts QR scanning and PIN confirmation
 * controls to authorized gate administrators.
 */

import React from "react";

import {
  ShieldAlert,
  LoaderCircle,
} from "lucide-react";

import CinematicReveal
  from "../common/CinematicReveal.jsx";

import ScannerPanel
  from "../verify/ScannerPanel.jsx";

import AuthorizationPanel
  from "../verify/AuthorizationPanel.jsx";

/**
 * Render the two-step gate verification terminal.
 */
export function VerifyPassSection({
  isDark,
  gatePass,
  onLogin,
}) {
  return (
    <section
      id="verify-pass"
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

        {/* Verification section heading */}
        <div className="mb-12">
          <span
            className="
              font-mono text-xs
              tracking-[0.3em] uppercase
              text-[#D4AF37]
            "
          >
            02 // TURNSTILE TERMINAL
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
            Gate Pass Verification
          </h2>

          <p
            className={`
              mt-4 text-sm max-w-xl
              leading-relaxed
              ${
                isDark
                  ? "text-[#F5F1E8]/65"
                  : "text-[#14110E]/70"
              }
            `}
          >
            Two-step authentication using a signed
            QR credential and the attendee's
            temporary six-digit PIN.
          </p>
        </div>

        {/* Only administrators can access the terminal. */}
        {gatePass.isAdmin ? (
          <div
            className="
              grid grid-cols-1
              lg:grid-cols-12
              gap-8 items-stretch
            "
          >
            {/* Step 1 — QR or manual Pass ID verification */}
            <ScannerPanel
              isDark={isDark}
              gatePass={gatePass}
            />

            {/* Step 2 — PIN confirmation */}
            <AuthorizationPanel
              isDark={isDark}
              gatePass={gatePass}
            />
          </div>
        ) : (
          /* Restricted access interface */
          <div
            className={`
              border border-[#8C7130]/45
              p-8 sm:p-12
              text-center backdrop-blur-sm
              ${
                isDark
                  ? "bg-[#101010]/80"
                  : "bg-[#F3ECE0]/90"
              }
            `}
          >
            {gatePass.authLoading ? (
              <LoaderCircle
                className="
                  w-9 h-9 mx-auto mb-4
                  text-[#D4AF37]
                  animate-spin
                "
              />
            ) : (
              <ShieldAlert
                className="
                  w-9 h-9 mx-auto mb-4
                  text-[#D4AF37]
                "
              />
            )}

            <h3
              className="
                font-mono text-sm
                tracking-widest
                text-[#D4AF37]
              "
            >
              {gatePass.authLoading
                ? "AUTHENTICATING"
                : "RESTRICTED TERMINAL"}
            </h3>

            <p
              role="status"
              className={`
                mt-3 text-sm
                ${
                  isDark
                    ? "text-[#F5F1E8]/65"
                    : "text-[#14110E]/70"
                }
              `}
            >
              {gatePass.authLoading
                ? "Checking your authentication session..."
                : "This terminal is restricted to authorized gate staff."}
            </p>

            {/* Allow unauthenticated staff to sign in. */}
            {!gatePass.user &&
              !gatePass.authLoading && (
                <button
                  type="button"
                  onClick={onLogin}
                  className="
                    mt-6 px-5 py-3
                    border border-[#D4AF37]
                    text-[#D4AF37]
                    font-mono text-xs
                    tracking-widest
                    hover:bg-[#D4AF37]/10
                    transition
                  "
                >
                  STAFF SIGN IN
                </button>
              )}
          </div>
        )}
      </CinematicReveal>
    </section>
  );
}

export default VerifyPassSection;