/**
 * GatePass 2FA — Cinematic background layers.
 *
 * Handles optimized scroll progress, cursor lighting,
 * floating gold particles, parallax photography
 * and theme-dependent background transitions.
 */

import React, {
  memo,
  useRef,
  useEffect,
} from "react";

import ConcertPhoto
  from "../common/ConcertPhoto.jsx";

import {
  FLOATING_MOTES,
} from "../../data/uiContent.js";
/**
 * Theme-adaptive scroll progress indicator.
 *
 * Uses native CSS scroll animation where supported,
 * with an animation-frame fallback for older browsers.
 */
const ScrollProgress = memo(function ScrollProgress({
  isDark,
}) {
  const progressRef = useRef(null);

  useEffect(() => {
    const bar = progressRef.current;

    if (!bar) return;

    // Prefer browser-driven scroll animations.
    const supportsScrollTimeline =
      typeof CSS !== "undefined" &&
      CSS.supports("animation-timeline: scroll(root block)");

    if (supportsScrollTimeline) {
      bar.style.animation =
        "gatepassScrollProgress 1ms linear both";

      bar.style.animationTimeline =
        "scroll(root block)";

      return () => {
        bar.style.animation = "";
        bar.style.animationTimeline = "";
      };
    }

    // Fallback for browsers without scroll timelines.
    let frame = null;
    let maximum = 1;

    function updateProgress() {
      frame = null;

      const progress = Math.max(
        0,
        Math.min(1, window.scrollY / maximum)
      );

      bar.style.transform = `scaleX(${progress})`;
    }

    function scheduleUpdate() {
      if (frame !== null) return;

      frame = requestAnimationFrame(updateProgress);
    }

    function measurePage() {
      maximum = Math.max(
        1,
        document.documentElement.scrollHeight -
          window.innerHeight
      );

      scheduleUpdate();
    }

    measurePage();
    updateProgress();

    window.addEventListener(
      "scroll",
      scheduleUpdate,
      { passive: true }
    );

    window.addEventListener(
      "resize",
      measurePage
    );

    let observer = null;

    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(measurePage);
      observer.observe(document.body);
    }

    return () => {
      window.removeEventListener(
        "scroll",
        scheduleUpdate
      );

      window.removeEventListener(
        "resize",
        measurePage
      );

      observer?.disconnect();

      if (frame !== null) {
        cancelAnimationFrame(frame);
      }
    };
  }, []);

  return (
    <>
      <style>{`
        @keyframes gatepassScrollProgress {
          from {
            transform: scaleX(0);
          }
          to {
            transform: scaleX(1);
          }
        }
      `}</style>

      <div
        aria-hidden="true"
        className={`
          fixed top-0 left-0 right-0
          h-[3px] z-[90]
          pointer-events-none

          ${
            isDark
              ? "bg-[#101010]"
              : "bg-[#D8CDB8]"
          }
        `}
      >
        <div
          ref={progressRef}
          style={{
            transform: "scaleX(0)",
            transformOrigin: "left center",
            willChange: "transform",
          }}
          className={`
            w-full h-full
            bg-gradient-to-r

            ${
              isDark
                ? `
                  from-[#8C7130]
                  via-[#D4AF37]
                  to-[#FFE9A3]
                `
                : `
                  from-[#000000]
                  via-[#000000]
                  to-[#000000]
                `
            }
          `}
        />
      </div>
    </>
  );
});
/**
 * Render decorative background effects.
 *
 * Existing cinematic animation values are supplied
 * by the useScrollAndPointer hook.
 */
export function BackgroundLayers({
  isDark,
  scrollRatio = 0,
  pointer = {
    x: 0,
    y: 0,
    normX: 0,
    normY: 0,
  },
  isTouchDevice = false,
  midSectionBlend = 0,
  deepSectionBlend = 0,
  bgScale = 1,
  reducedMotion = false,
}) {
  return (
    <>
      {/* ==============================
          OPTIMIZED GOLD SCROLL PROGRESS
          ============================== */}

      <ScrollProgress isDark={isDark} />


      {/* ==============================
          CURSOR-FOLLOWING GOLD SPOTLIGHT
          ============================== */}

      {!isTouchDevice && !reducedMotion && (
        <div
          aria-hidden="true"
          style={{
            background: `
              radial-gradient(
                520px circle
                at ${pointer.x}px ${pointer.y}px,
                rgba(
                  212, 175, 55,
                  ${isDark ? 0.095 : 0.14}
                ),
                transparent 70%
              )
            `,
          }}
          className="
            fixed inset-0
            pointer-events-none
            z-20
          "
        />
      )}


      {/* ==============================
          SUBTLE FILM GRAIN
          ============================== */}

      <div
        aria-hidden="true"
        style={{
          backgroundImage: `
            radial-gradient(
              ${
                isDark
                  ? "rgba(242,216,138,0.07)"
                  : "rgba(140,113,48,0.12)"
              }
              1px,
              transparent 0
            )
          `,

          backgroundSize: "28px 28px",
        }}
        className="
          fixed inset-0
          pointer-events-none
          z-10 opacity-[0.45]
        "
      />


      {/* ==============================
          FLOATING GOLD PARTICLES
          ============================== */}

      <div
        aria-hidden="true"
        className="
          fixed inset-0
          pointer-events-none
          z-10 overflow-hidden
          motion-reduce:hidden
        "
      >
        {FLOATING_MOTES.map((mote, index) => (
          <span
            key={index}
            style={{
              left: mote.left,

              top: mote.top,

              animation: `
                floatMote
                ${mote.duration}
                ease-in-out
                ${mote.delay}
                infinite
              `,
            }}
            className="
              absolute
              w-1 h-1
              rounded-full
              bg-[#F2D88A]
            "
          />
        ))}
      </div>


      {/* ==============================
          CINEMATIC BACKGROUND CONTAINER
          ============================== */}

      <div
        aria-hidden="true"
        style={{
          backfaceVisibility: "hidden",

          WebkitBackfaceVisibility: "hidden",
        }}
        className="
          fixed inset-0
          pointer-events-none
          z-0 overflow-hidden
        "
      >

        {/* Layer 1 — Golden Monument */}

        <div
          style={{
            opacity: (isDark ? 0.56 : 0.24) * (1 - midSectionBlend),

            transform: `
              scale3d(
                ${bgScale},
                ${bgScale},
                1
              )
              translate3d(
                ${pointer.normX * -10}px,
                ${pointer.normY * -10}px,
                0
              )
            `,

            backfaceVisibility: "hidden",
          }}
          className="
            absolute inset-0
            will-change-[transform,opacity]
            transition-opacity duration-[180ms] ease-linear
            motion-reduce:transition-none
          "
        >
          <ConcertPhoto
            assetKey="goldenMonument"
            objectPosition="50% 38%"
            className="
              w-full h-full
              object-cover
            "
          />
        </div>


        {/* Layer 2 — Full Moon Stage */}

        <div
          style={{
            opacity:
              midSectionBlend *
              (isDark ? 0.36 : 0.16) *
              (1 - deepSectionBlend),

            transform: `
              scale3d(
                ${1.02 + (reducedMotion ? 0 : scrollRatio * 0.08)},
                ${1.02 + (reducedMotion ? 0 : scrollRatio * 0.08)},
                1
              )
              translate3d(
                ${pointer.normX * 8}px,
                0,
                0
              )
            `,

            backfaceVisibility: "hidden",
          }}
          className="
            absolute inset-0
            will-change-[transform,opacity]
            transition-opacity duration-[180ms] ease-linear
            motion-reduce:transition-none
          "
        >
          <ConcertPhoto
            assetKey="fullMoonStage"
            objectPosition="50% 42%"
            className="
              w-full h-full
              object-cover
            "
          />
        </div>


        {/* Layer 3 — Crimson Ritual */}

        <div
          style={{
            opacity:
              deepSectionBlend *
              (isDark ? 0.32 : 0.14),

            transform: `
              scale3d(
                ${1.04 + (reducedMotion ? 0 : scrollRatio * 0.06)},
                ${1.04 + (reducedMotion ? 0 : scrollRatio * 0.06)},
                1
              )
            `,

            backfaceVisibility: "hidden",
          }}
          className="
            absolute inset-0
            will-change-[transform,opacity]
            transition-opacity duration-[180ms] ease-linear
            motion-reduce:transition-none
          "
        >
          <ConcertPhoto
            assetKey="crimsonRitual"
            objectPosition="46% 42%"
            className="
              w-full h-full
              object-cover
            "
          />
        </div>


        {/* ==============================
            THEME-ADAPTIVE VIGNETTE
            ============================== */}

        <div
          style={{
            background: isDark
              ? `
                radial-gradient(
                  circle at 50% 28%,
                  rgba(212,175,55,0.12) 0%,
                  rgba(5,5,5,0.56) 60%,
                  #050505 95%
                )
              `
              : `
                radial-gradient(
                  circle at 50% 28%,
                  rgba(212,175,55,0.14) 0%,
                  rgba(250,246,238,0.78) 62%,
                  #FAF6EE 95%
                )
              `,
          }}
          className="absolute inset-0"
        />


        {/* Vertical gradient improves readability. */}

        <div
          className={`
            absolute inset-0
            bg-gradient-to-b
            ${
              isDark
                ? "from-[#050505]/60 via-transparent to-[#050505]"
                : "from-[#FAF6EE]/75 via-transparent to-[#FAF6EE]"
            }
          `}
        />
      </div>
    </>
  );
}

export default BackgroundLayers;