/**
 * GatePass 2FA — Guest digital credential section.
 *
 * Displays only the authenticated guest's own pass.
 * No hard-coded credentials or simulated PINs.
 */

import React from "react";

import {
  ShieldCheck,
  Lock,
  RefreshCw,
  LoaderCircle,
} from "lucide-react";

import CinematicReveal
  from "../common/CinematicReveal.jsx";

import HangingPass
  from "../pass/HangingPass.jsx";

/**
 * Render the guest's personal digital credential.
 */
export function DigitalPassSection({
  isDark,
  gatePass,
  isTouchDevice = false,
  onLogin,
}) {
  // A credential can only be displayed for a guest.
  const hasGuestPass = Boolean(
    gatePass.isGuest &&
    gatePass.guestPass
  );

  // Refresh the authenticated guest's credential.
  function handleRefresh() {
    void gatePass.refreshGuestPass();
  }

  // Determine which message should appear without a pass.
  function getStatusMessage() {
    if (gatePass.authLoading) {
      return "Checking your authentication session...";
    }

    if (gatePass.isGuest) {
      return (
        gatePass.guestError ||
        "Loading your personal credential..."
      );
    }

    if (gatePass.user) {
      return (
        "A guest account is required to view a personal pass."
      );
    }

    return "Sign in to access your personal concert credential.";
  }

  return (
    <section
      id="digital-pass"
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
        <div
          className="
            grid grid-cols-1
            lg:grid-cols-12
            gap-12 items-center
          "
        >

          {/* Left side — Credential instructions */}
          <div className="lg:col-span-5 space-y-6">
            <span
              className="
                font-mono text-xs
                tracking-[0.3em]
                uppercase text-[#D4AF37]
              "
            >
              03 // ATTENDEE CREDENTIAL
            </span>

            <h2
              style={{
                fontFamily:
                  "'Cormorant Garamond', Georgia, serif",
              }}
              className={`
                text-4xl sm:text-5xl
                font-semibold
                ${
                  isDark
                    ? "text-[#F5F1E8]"
                    : "text-[#14110E]"
                }
              `}
            >
              Digital Concert Gate Pass
            </h2>

            <p
              className={`
                text-sm leading-relaxed
                ${
                  isDark
                    ? "text-[#F5F1E8]/70"
                    : "text-[#14110E]/75"
                }
              `}
            >
              Your personal credential is digitally
              signed and linked to your authenticated
              account. Present the QR code to authorized
              gate staff to initiate verification.
            </p>

            <p
              className={`
                text-sm leading-relaxed
                ${
                  isDark
                    ? "text-[#F5F1E8]/70"
                    : "text-[#14110E]/75"
                }
              `}
            >
              Drag the badge to swing the black-and-gold
              lanyard, or click to flip and reveal your
              private PIN after a valid scan.
            </p>

            {/* Security information */}
            <div
              className="
                flex items-start gap-3
                p-4 border
                border-[#8C7130]/35
                bg-[#D4AF37]/5
              "
            >
              <ShieldCheck
                className="
                  w-5 h-5 shrink-0
                  text-[#D4AF37]
                "
              />

              <div>
                <span
                  className="
                    font-mono text-[10px]
                    tracking-widest
                    text-[#D4AF37]
                  "
                >
                  SINGLE-ENTRY SECURITY
                </span>

                <p
                  className={`
                    mt-2 text-xs leading-relaxed
                    ${
                      isDark
                        ? "text-[#F5F1E8]/65"
                        : "text-[#14110E]/70"
                    }
                  `}
                >
                  Your PIN becomes available after
                  successful credential verification.
                  It expires after two minutes.
                  A redeemed pass cannot be used again.
                </p>
              </div>
            </div>
          </div>

          {/* Right side — Guest credential */}
          {hasGuestPass ? (
            <HangingPass
              key={gatePass.guestPass.passId}
              pass={gatePass.guestPass}
              seconds={gatePass.guestPinSeconds}
              isTouchDevice={isTouchDevice}
            />
          ) : (
            /* Authentication or unavailable credential state */
            <div
              className={`
                lg:col-span-7
                border border-[#8C7130]/45
                p-8 sm:p-12
                text-center space-y-4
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
                    w-10 h-10 mx-auto
                    text-[#D4AF37]
                    animate-spin
                  "
                />
              ) : (
                <Lock
                  className="
                    w-10 h-10 mx-auto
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
                PERSONAL CREDENTIAL
              </h3>

              <p
                role="status"
                className={`
                  text-sm
                  ${
                    isDark
                      ? "text-[#F5F1E8]/70"
                      : "text-[#14110E]/70"
                  }
                `}
              >
                {getStatusMessage()}
              </p>

              {/* Guest login button */}
              {!gatePass.user &&
                !gatePass.authLoading && (
                  <button
                    type="button"
                    onClick={onLogin}
                    className="
                      border border-[#D4AF37]
                      px-5 py-3
                      text-[#D4AF37]
                      font-mono text-xs
                      tracking-widest
                      hover:bg-[#D4AF37]/10
                      transition
                    "
                  >
                    GUEST SIGN IN
                  </button>
                )}

              {/* Refresh a guest's credential manually. */}
              {gatePass.isGuest && (
                <button
                  type="button"
                  onClick={handleRefresh}
                  className="
                    inline-flex items-center gap-2
                    border border-[#D4AF37]
                    px-5 py-3
                    text-[#D4AF37]
                    font-mono text-xs
                    tracking-widest
                    hover:bg-[#D4AF37]/10
                    transition
                  "
                >
                  <RefreshCw size={14} />

                  REFRESH PASS
                </button>
              )}
            </div>
          )}
        </div>
      </CinematicReveal>
    </section>
  );
}

export default DigitalPassSection;