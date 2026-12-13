/**
 * GatePass 2FA — Interactive landing section.
 *
 * Displays the main concert headline, navigation buttons,
 * interactive photography and scene selection controls.
 */

import React from "react";

import ConcertPhoto
  from "../common/ConcertPhoto.jsx";

import MagneticButton
  from "../common/MagneticButton.jsx";

import { ArrowDown } from "lucide-react";

import {
  HERO_SHOWCASE_TABS,
} from "../../data/concertImages.js";

/**
 * Render the main concert landing section.
 */
export function HeroSection({
  isDark,
  isTouchDevice,
  pointer,
  heroShowcaseKey,
  setHeroShowcaseKey,
}) {
  // Scroll to the gate verification section.
  function scrollToVerification() {
    document
      .getElementById("verify-pass")
      ?.scrollIntoView({
        behavior: "smooth",
      });
  }

  return (
    <section
      id="hero"
      className="
        relative z-10
        scroll-mt-28 md:scroll-mt-20
        min-h-[calc(100vh-4rem)]
        flex flex-col justify-between
        px-4 sm:px-8 pt-10 pb-10
        max-w-6xl mx-auto
      "
    >
      {/* Top architectural metadata */}
      <div
        className="
          flex items-center justify-between
          text-[11px] font-mono
          tracking-[0.25em] uppercase
          text-[#8C7130]
        "
      >
        <span>
          AWS HACKATHON @ KIIT // SINGLE-ENTRY 2FA
        </span>

        <span className="hidden sm:inline text-[#D4AF37]">
          MUMBAI · DEC 2026
        </span>
      </div>

      {/* Main split-screen hero composition */}
      <div
        className="
          my-auto py-10
          grid grid-cols-1 lg:grid-cols-12
          gap-10 items-center
        "
      >
        {/* Left side — Concert headline */}
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-3 mb-6">
            <span className="h-[1px] w-8 bg-[#D4AF37]" />

            <span
              style={{
                fontFamily:
                  "'Space Grotesk', sans-serif",
              }}
              className="
                text-xs sm:text-sm
                tracking-[0.35em]
                uppercase text-[#D4AF37]
                font-medium
              "
            >
              THE WEEKND / LIVE EXPERIENCE
            </span>
          </div>

          <h1
            style={{
              fontFamily:
                "'Cormorant Garamond', Georgia, serif",
            }}
            className={`
              text-5xl sm:text-7xl md:text-8xl
              font-semibold
              tracking-[-0.02em]
              leading-[0.95]
              ${
                isDark
                  ? "text-[#F5F1E8]"
                  : "text-[#14110E]"
              }
            `}
          >
            THE NIGHT

            <br />

            <span
              className={`
                italic
                ${
                  isDark
                    ? "text-[#F2D88A]"
                    : "text-[#9E7B1E]"
                }
              `}
            >
              IS YOURS.
            </span>
          </h1>

          <p
            style={{
              fontFamily: "'Inter', sans-serif",
            }}
            className={`
              mt-6 text-base sm:text-lg
              font-light tracking-wide
              max-w-xl leading-relaxed
              ${
                isDark
                  ? "text-[#F5F1E8]/80"
                  : "text-[#14110E]/75"
              }
            `}
          >
            Your access. Your moment. Your experience.
            Cryptographically bound to a single entry
            through signed QR verification and your
            personal 6-digit spot PIN.
          </p>

          {/* Primary navigation buttons */}
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <MagneticButton
              onClick={scrollToVerification}
              className="
                group px-8 py-4
                bg-[#D4AF37]
                hover:bg-[#F2D88A]
                text-[#050505]
                font-semibold
                text-xs sm:text-sm
                tracking-[0.24em]
                uppercase transition-colors
                inline-flex items-center gap-3
              "
            >
              <span
                style={{
                  fontFamily:
                    "'Space Grotesk', sans-serif",
                }}
              >
                ENTER THE EXPERIENCE
              </span>

              <ArrowDown
                className="
                  w-4 h-4 transition-transform
                  group-hover:translate-y-0.5
                "
              />
            </MagneticButton>

            <a
              href="#digital-pass"
              style={{
                fontFamily:
                  "'Space Grotesk', sans-serif",
              }}
              className={`
                px-6 py-4 border
                text-xs sm:text-sm
                tracking-[0.22em]
                uppercase transition
                ${
                  isDark
                    ? "border-[#8C7130]/55 hover:border-[#D4AF37] text-[#F5F1E8]/90 hover:text-[#F2D88A]"
                    : "border-[#8C7130]/60 hover:border-[#9E7B1E] text-[#14110E] hover:text-[#9E7B1E]"
                }
              `}
            >
              VIEW DIGITAL CREDENTIAL
            </a>
          </div>
        </div>

        {/* Right side — Interactive concert photograph */}
        <div
          className="
            lg:col-span-5
            flex flex-col
            items-center lg:items-end
          "
        >
          <div
            style={{
              transform: !isTouchDevice
                ? `translate3d(
                    ${pointer.normX * 10}px,
                    ${pointer.normY * 8}px,
                    0
                  )`
                : "translateZ(0)",

              backfaceVisibility: "hidden",
            }}
            className={`
              relative w-full max-w-[380px]
              aspect-[3/4] overflow-hidden
              border will-change-transform
              transition-shadow duration-300
              ${
                isDark
                  ? "border-[#D4AF37]/45 bg-[#101010] shadow-[0_28px_75px_rgba(0,0,0,0.9)]"
                  : "border-[#9E7B1E]/55 bg-[#101010] shadow-[0_28px_65px_rgba(20,17,14,0.22)]"
              }
            `}
          >
            <ConcertPhoto
              assetKey={heroShowcaseKey}
              className="
                w-full h-full object-cover
                transition-transform
                duration-1000 ease-out
                hover:scale-105
              "
            />

            <div
              className="
                absolute inset-0
                bg-gradient-to-t
                from-[#050505]
                via-transparent to-transparent
                opacity-65 pointer-events-none
              "
            />

            <div
              className="
                absolute bottom-4 left-4 right-4
                flex items-center justify-between
                font-mono text-[10px]
                tracking-[0.24em]
                text-[#F2D88A]
              "
            >
              <span>AFTER HOURS TIL DAWN</span>

              <span>XO TOUR</span>
            </div>
          </div>

          {/* Photograph scene selection */}
          <div
            className="
              mt-3 w-full max-w-[380px]
              grid grid-cols-4 gap-1.5
            "
          >
            {HERO_SHOWCASE_TABS.map((tab) => {
              const active =
                heroShowcaseKey === tab.key;

              return (
                <button
                  key={tab.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setHeroShowcaseKey(tab.key)
                  }
                  className={`
                    py-1.5 border
                    font-mono text-[9px]
                    tracking-wider uppercase
                    transition
                    ${
                      active
                        ? "border-[#D4AF37] bg-[#D4AF37] text-[#050505] font-bold"
                        : isDark
                          ? "border-[#8C7130]/35 bg-[#101010]/85 text-[#F5F1E8]/70 hover:border-[#D4AF37]"
                          : "border-[#8C7130]/45 bg-[#F3ECE0] text-[#14110E]/75 hover:border-[#9E7B1E]"
                    }
                  `}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom animated scroll indicator */}
      <div
        className="
          flex items-center justify-between
          pt-4 border-t border-[#8C7130]/20
        "
      >
        <span
          className="
            font-mono text-[10px]
            tracking-[0.26em] uppercase
            text-[#8C7130]
          "
        >
          SCROLL TO INITIALIZE GATE PROTOCOL
        </span>

        <div className="flex items-center gap-3">
          <span
            className="
              w-[1px] h-7
              bg-gradient-to-b
              from-[#D4AF37] to-transparent
              animate-pulse
            "
          />
        </div>
      </div>
    </section>
  );
}

export default HeroSection;