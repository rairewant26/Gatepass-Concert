/**
 * GatePass 2FA — Sliding section navigation.
 *
 * Renders section anchor links with a single GPU-accelerated
 * gold highlight pill that glides smoothly to the active link.
 * Supports both desktop inline layout and mobile scrollable pills.
 */

import React, {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  useCallback,
} from "react";

export function SectionNav({
  sections = [],
  activeId = "",
  onSelect,
  isDark = true,
  variant = "desktop",
}) {
  const isMobile = variant === "mobile";

  const scrollContainerRef = useRef(null);
  const navListRef = useRef(null);
  const linkRefs = useRef({});
  const hasMeasuredRef = useRef(false);

  const [highlight, setHighlight] = useState({
    left: 0,
    width: 0,
    ready: false,
  });

  const [prefersReducedMotion, setPrefersReducedMotion] =
    useState(() =>
      typeof window !== "undefined"
        ? window.matchMedia(
            "(prefers-reduced-motion: reduce)"
          ).matches
        : false
    );

  // Track the user's reduced-motion preference dynamically.
  useEffect(() => {
    const mediaQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    function handleMotionChange(event) {
      setPrefersReducedMotion(event.matches);
    }

    setPrefersReducedMotion(mediaQuery.matches);
    mediaQuery.addEventListener(
      "change",
      handleMotionChange
    );

    return () => {
      mediaQuery.removeEventListener(
        "change",
        handleMotionChange
      );
    };
  }, []);

  /**
   * Measure the active link's offsetLeft and offsetWidth
   * relative to the shared link container.
   */
  const measureHighlight = useCallback(() => {
    const activeElement = linkRefs.current[activeId];

    if (!activeElement) {
      setHighlight((previous) =>
        previous.ready
          ? { ...previous, ready: false }
          : previous
      );
      return;
    }

    const nextLeft = activeElement.offsetLeft;
    const nextWidth = activeElement.offsetWidth;

    setHighlight((previous) => {
      if (
        previous.ready &&
        previous.left === nextLeft &&
        previous.width === nextWidth
      ) {
        return previous;
      }

      return {
        left: nextLeft,
        width: nextWidth,
        ready: true,
      };
    });
  }, [activeId]);

  // Measure synchronously before paint so there is no initial jump.
  useLayoutEffect(() => {
    measureHighlight();

    if (linkRefs.current[activeId]) {
      hasMeasuredRef.current = true;
    }
  }, [measureHighlight, activeId, isDark, variant, sections]);

  // Re-measure on window resize, container resize, and font loading.
  useEffect(() => {
    let active = true;

    const handleMeasure = () => {
      if (active) {
        measureHighlight();
      }
    };

    window.addEventListener("resize", handleMeasure);

    let resizeObserver = null;

    if (
      typeof ResizeObserver !== "undefined" &&
      navListRef.current
    ) {
      resizeObserver = new ResizeObserver(handleMeasure);
      resizeObserver.observe(navListRef.current);
    }

    const fontSet = document.fonts;

    if (fontSet) {
      fontSet.ready.then(handleMeasure);
      fontSet.addEventListener("loadingdone", handleMeasure);
    }

    return () => {
      active = false;
      window.removeEventListener("resize", handleMeasure);
      resizeObserver?.disconnect();
      fontSet?.removeEventListener(
        "loadingdone",
        handleMeasure
      );
    };
  }, [measureHighlight]);

  // Auto-scroll the active pill into view horizontally on mobile.
  useEffect(() => {
    if (!isMobile) return;

    const container = scrollContainerRef.current;
    const activeElement = linkRefs.current[activeId];

    if (!container || !activeElement) return;

    const targetLeft =
      activeElement.offsetLeft -
      (container.clientWidth - activeElement.offsetWidth) /
        2;

    container.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }, [activeId, isMobile, prefersReducedMotion]);

  // Smooth-scroll to the target section and lock scroll-spying.
  function handleLinkClick(event, sectionId) {
    event.preventDefault();

    onSelect?.(sectionId);

    const targetElement =
      document.getElementById(sectionId);

    if (targetElement) {
      targetElement.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "start",
      });
    }
  }

  const transitionDuration =
    prefersReducedMotion || !hasMeasuredRef.current
      ? "0ms"
      : "380ms";

  return (
    <nav
      ref={scrollContainerRef}
      aria-label={
        isMobile
          ? "Mobile section navigation"
          : "Primary sections"
      }
      style={{
        fontFamily: "'Space Grotesk', sans-serif",
      }}
      className={
        isMobile
          ? `
            w-full overflow-x-auto
            [scrollbar-width:none]
            [-ms-overflow-style:none]
            [&::-webkit-scrollbar]:hidden
          `
          : "flex items-center"
      }
    >
      <div
        ref={navListRef}
        className={`
          relative flex items-center
          ${
            isMobile
              ? "w-max gap-1 py-1.5 px-1"
              : "gap-1 lg:gap-2 py-1"
          }
        `}
      >
        {/* Single shared sliding highlight pill */}
        <span
          aria-hidden="true"
          style={{
            width: `${highlight.width}px`,
            transform: `translate3d(${highlight.left}px, 0, 0)`,
            opacity: highlight.ready ? 1 : 0,
            transitionProperty: "transform, width, opacity",
            transitionDuration,
            transitionTimingFunction:
              "cubic-bezier(0.22, 1, 0.36, 1)",
          }}
          className={`
            pointer-events-none
            absolute top-1 bottom-1 left-0
            rounded-full border
            will-change-transform
            ${
              isDark
                ? "border-[#D4AF37]/55 bg-[#D4AF37]/14 shadow-[0_0_16px_rgba(212,175,55,0.12)]"
                : "border-[#9E7B1E]/55 bg-[#D4AF37]/20 shadow-[0_0_12px_rgba(140,113,48,0.1)]"
            }
          `}
        />

        {sections.map((section) => {
          const isActive = section.id === activeId;

          return (
            <a
              key={section.id}
              ref={(node) => {
                if (node) {
                  linkRefs.current[section.id] = node;
                } else {
                  delete linkRefs.current[section.id];
                }
              }}
              href={`#${section.id}`}
              aria-current={isActive ? "location" : undefined}
              onClick={(event) =>
                handleLinkClick(event, section.id)
              }
              className={`
                relative z-10 shrink-0
                whitespace-nowrap rounded-full
                uppercase transition-colors duration-200
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-[#D4AF37]
                focus-visible:ring-offset-2
                ${
                  isDark
                    ? "focus-visible:ring-offset-[#050505]"
                    : "focus-visible:ring-offset-[#FAF6EE]"
                }
                ${
                  isMobile
                    ? "px-3 py-1.5 text-[10px] tracking-[0.18em]"
                    : "px-3 lg:px-3.5 py-1.5 text-[11px] tracking-[0.2em]"
                }
                ${
                  isActive
                    ? isDark
                      ? "text-[#F2D88A] font-semibold"
                      : "text-[#8C6A14] font-semibold"
                    : isDark
                      ? "text-[#F5F1E8]/65 hover:text-[#D4AF37]"
                      : "text-[#14110E]/70 hover:text-[#9E7B1E]"
                }
              `}
            >
              {section.label}
            </a>
          );
        })}
      </div>
    </nav>
  );
}

export default SectionNav;
