/**
 * Tracks scrolling and pointer movement.
 *
 * Used by cinematic backgrounds, parallax,
 * spotlight effects and hero photography.
 */

import {
  useState,
  useEffect,
} from "react";

// Restrict a value to a specified range.
function clamp(value, min, max) {
  return Math.max(
    min,
    Math.min(max, value)
  );
}

export function useScrollAndPointer() {
  const [scrollY, setScrollY] =
    useState(0);

  const [scrollRatio, setScrollRatio] =
    useState(0);

  const [pointer, setPointer] =
    useState({
      x: 0,
      y: 0,
      normX: 0,
      normY: 0,
    });

  const [isTouchDevice, setIsTouchDevice] =
    useState(false);

  /**
   * Detect devices with touch-oriented input.
   */
  useEffect(() => {
    const query = window.matchMedia(
      "(pointer: coarse)"
    );

    function updateDevice() {
      setIsTouchDevice(query.matches);
    }

    updateDevice();

    query.addEventListener(
      "change",
      updateDevice
    );

    return () => {
      query.removeEventListener(
        "change",
        updateDevice
      );
    };
  }, []);

  /**
   * Track scrolling with animation-frame throttling.
   */
  useEffect(() => {
    let frame = null;

    function updateScroll() {
      const position = window.scrollY;

      const maximum = Math.max(
        1,

        document.documentElement.scrollHeight -
          window.innerHeight
      );

      setScrollY(position);

      setScrollRatio(
        clamp(position / maximum, 0, 1)
      );

      frame = null;
    }

    function handleScroll() {
      if (frame !== null) return;

      frame = requestAnimationFrame(
        updateScroll
      );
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

    return () => {
      window.removeEventListener(
        "scroll",
        handleScroll
      );

      window.removeEventListener(
        "resize",
        handleScroll
      );

      if (frame !== null) {
        cancelAnimationFrame(frame);
      }
    };
  }, []);

  /**
   * Track pointer coordinates for desktop animations.
   */
  useEffect(() => {
    if (isTouchDevice) return;

    let frame = null;

    let latestX = window.innerWidth / 2;

    let latestY = window.innerHeight / 2;

    function updatePointer() {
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

      frame = null;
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
  }, [isTouchDevice]);

  // Fade between background scenes while scrolling.
  const midSectionBlend = clamp(
    (scrollY - 380) / 650,
    0,
    1
  );

  const deepSectionBlend = clamp(
    (scrollY - 1250) / 700,
    0,
    1
  );

  // Gradually increase background image scale.
  const bgScale =
    1 + scrollRatio * 0.14;

  return {
    scrollY,
    scrollRatio,
    pointer,
    isTouchDevice,
    midSectionBlend,
    deepSectionBlend,
    bgScale,
  };
}

export default useScrollAndPointer;