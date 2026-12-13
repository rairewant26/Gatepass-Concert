/**
 * Reveals content when it enters the viewport.
 * Uses IntersectionObserver instead of scroll listeners.
 */

import React, {
  useState,
  useEffect,
  useRef,
} from "react";

export function CinematicReveal({
  children,
  delay = 0,
  className = "",
}) {
  const elementRef = useRef(null);

  const [visible, setVisible] =
    useState(false);

  // Observe the element until it becomes visible.
  useEffect(() => {
    const element = elementRef.current;

    if (!element) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (
      reducedMotion ||
      !("IntersectionObserver" in window)
    ) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);

          observer.disconnect();
        }
      },
      {
        threshold: 0.14,
      }
    );

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <div
      ref={elementRef}
      className={`
        transition-all
        duration-1000
        ease-out
        motion-reduce:transition-none

        ${
          visible
            ? "opacity-100 translate-y-0 blur-0"
            : "opacity-0 translate-y-8 blur-[2px]"
        }

        ${className}
      `}
      style={{
        transitionDelay: `${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}

export default CinematicReveal;