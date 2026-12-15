/**
 * Tracks scrolling and pointer movement.
 *
 * Handles cinematic background crossfades,
 * parallax, spotlight effects and reduced motion.
 */

import { useState, useEffect } from "react";

// Restrict a value to a specified range.
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// Smooth acceleration and deceleration of fades.
function smoothstep(value) {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

export function useScrollAndPointer() {
  const [scrollY, setScrollY] = useState(0);

  const [scrollRatio, setScrollRatio] = useState(0);

  const [pointer, setPointer] = useState({
    x: 0,
    y: 0,
    normX: 0,
    normY: 0,
  });

  const [isTouchDevice, setIsTouchDevice] =
    useState(false);

  const [reducedMotion, setReducedMotion] =
    useState(false);

  /**
   * Detect touch devices and reduced-motion preferences.
   */
  useEffect(() => {
    const touch = window.matchMedia(
      "(pointer: coarse)"
    );

    const motion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    function updatePreferences() {
      setIsTouchDevice(touch.matches);
      setReducedMotion(motion.matches);
    }

    updatePreferences();

    touch.addEventListener(
      "change",
      updatePreferences
    );

    motion.addEventListener(
      "change",
      updatePreferences
    );

    return () => {
      touch.removeEventListener(
        "change",
        updatePreferences
      );

      motion.removeEventListener(
        "change",
        updatePreferences
      );
    };
  }, []);

  /**
   * Track scrolling using animation-frame throttling.
   */
  useEffect(() => {
    let frame = null;

    function updateScroll() {
      frame = null;

      const position = Math.max(
        0,
        window.scrollY
      );

      const maximum = Math.max(
        1,
        document.documentElement.scrollHeight -
          window.innerHeight
      );

      setScrollY(position);

      setScrollRatio(
        clamp(position / maximum, 0, 1)
      );
    }

    function handleScroll() {
      if (frame === null) {
        frame = requestAnimationFrame(updateScroll);
      }
    }

    updateScroll();

    window.addEventListener(
      "scroll",
      handleScroll,
      { passive: true }
    );

    window.addEventListener(
      "resize",
      handleScroll
    );

    // Recalculate when the page height changes.
    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(handleScroll)
        : null;

    observer?.observe(document.body);

    return () => {
      window.removeEventListener(
        "scroll",
        handleScroll
      );

      window.removeEventListener(
        "resize",
        handleScroll
      );

      observer?.disconnect();

      if (frame !== null) {
        cancelAnimationFrame(frame);
      }
    };
  }, []);

  /**
   * Track pointer coordinates for desktop animations.
   */
  useEffect(() => {
    if (isTouchDevice || reducedMotion) return;

    let frame = null;

    let latestX = window.innerWidth / 2;
    let latestY = window.innerHeight / 2;

    function updatePointer() {
      frame = null;

      const width = Math.max(
        1,
        window.innerWidth
      );

      const height = Math.max(
        1,
        window.innerHeight
      );

      setPointer({
        x: latestX,
        y: latestY,

        normX:
          (latestX / width - 0.5) * 2,

        normY:
          (latestY / height - 0.5) * 2,
      });
    }

    function handlePointer(event) {
      latestX = event.clientX;
      latestY = event.clientY;

      if (frame === null) {
        frame = requestAnimationFrame(
          updatePointer
        );
      }
    }

    updatePointer();

    window.addEventListener(
      "pointermove",
      handlePointer,
      { passive: true }
    );

    return () => {
      window.removeEventListener(
        "pointermove",
        handlePointer
      );

      if (frame !== null) {
        cancelAnimationFrame(frame);
      }
    };
  }, [isTouchDevice, reducedMotion]);

  // ==========================================
  // CINEMATIC BACKGROUND CROSSFADE
  // ==========================================

  // Golden Monument → Full Moon Stage.
  // Transition starts at 380px and ends at 1580px.
  const midSectionBlend = smoothstep(
    (scrollY - 380) / 1200
  );

  // Full Moon Stage → Crimson Ritual.
  // Transition starts at 1580px and ends at 2780px.
  const deepSectionBlend = smoothstep(
    (scrollY - 1580) / 1200
  );

  // Gradual cinematic zoom.
  const bgScale = reducedMotion
    ? 1
    : 1 + scrollRatio * 0.14;

  return {
    scrollY,
    scrollRatio,

    pointer:
      reducedMotion || isTouchDevice
        ? {
            x: 0,
            y: 0,
            normX: 0,
            normY: 0,
          }
        : pointer,

    isTouchDevice,
    reducedMotion,
    midSectionBlend,
    deepSectionBlend,
    bgScale,
  };
}

export default useScrollAndPointer;