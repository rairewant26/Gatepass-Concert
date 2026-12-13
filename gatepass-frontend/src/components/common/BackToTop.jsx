/**
 * GatePass 2FA — Minimal floating Back to Top arrow.
 *
 * Displays a glowing golden arrow at the bottom
 * centre of the screen after scrolling down.
 */

import React, { useState, useEffect } from "react";
import { ArrowUp } from "lucide-react";

const SCROLL_THRESHOLD = 400;

export function BackToTop({ isDark = true }) {
  const [isVisible, setIsVisible] = useState(false);

  // Monitor scrolling without re-rendering the App.
  useEffect(() => {
    let frame = null;

    function updateVisibility() {
      setIsVisible(window.scrollY > SCROLL_THRESHOLD);
      frame = null;
    }

    function handleScroll() {
      if (frame !== null) return;

      frame = requestAnimationFrame(updateVisibility);
    }

    updateVisibility();

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);

      if (frame !== null) {
        cancelAnimationFrame(frame);
      }
    };
  }, []);

  // Smoothly return to the top of the website.
  function scrollToTop() {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? "instant" : "smooth",
    });
  }

  return (
    <div
      style={{
        bottom:
          "calc(24px + env(safe-area-inset-bottom, 0px))",
      }}
      className="
        fixed left-1/2 -translate-x-1/2
        z-[70]
        pointer-events-none
      "
    >
      <button
        type="button"
        onClick={scrollToTop}
        aria-label="Back to top"
        title="Back to top"
        aria-hidden={!isVisible}
        tabIndex={isVisible ? 0 : -1}
        disabled={!isVisible}
        className={`
          group

          w-14 h-14

          flex items-center justify-center

          bg-transparent
          border-none
          shadow-none
          rounded-full

          transition-[opacity,transform]
          duration-500 ease-out

          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-[#D4AF37]

          motion-reduce:transition-none
          motion-reduce:transform-none

          ${
            isVisible
              ? "opacity-100 translate-y-0 pointer-events-auto"
              : "opacity-0 translate-y-4 pointer-events-none"
          }
        `}
      >
        <ArrowUp
          size={32}
          strokeWidth={1.8}
          className={`
            transition-all duration-300

            group-hover:-translate-y-2
            group-hover:scale-110

            motion-reduce:transition-none
            motion-reduce:transform-none

            ${
              isDark
                ? `
                  text-[#D4AF37]
                  drop-shadow-[0_0_8px_rgba(212,175,55,0.85)]

                  group-hover:text-[#FFE9A3]
                  group-hover:drop-shadow-[0_0_16px_rgba(212,175,55,1)]
                `
                : `
                  text-[#9E7B1E]
                  drop-shadow-[0_0_6px_rgba(158,123,30,0.6)]

                  group-hover:text-[#D4AF37]
                  group-hover:drop-shadow-[0_0_14px_rgba(212,175,55,0.9)]
                `
            }
          `}
        />
      </button>
    </div>
  );
}

export default BackToTop;