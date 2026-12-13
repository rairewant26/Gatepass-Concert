/**
 * GatePass 2FA — Sliding section navigation.
 *
 * Renders section anchor links with a shared
 * gold highlight that follows the active link.
 *
 * Supports desktop navigation, mobile scrolling,
 * dynamic header resizing and reduced motion.
 */

import React, {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  useCallback,
} from "react";

const HEADER_RESIZE_EVENT =
  "gatepass:header-resized";

/**
 * Main sliding section navigation component.
 */
export function SectionNav({
  sections = [],
  activeId = "",
  onSelect,
  isDark = true,
  variant = "desktop",
  condensed = false,
}) {
  const isMobile = variant === "mobile";

  const scrollContainerRef = useRef(null);
  const navListRef = useRef(null);
  const highlightRef = useRef(null);
  const linkRefs = useRef({});

  const hasMeasuredRef = useRef(false);

  const [prefersReducedMotion, setPrefersReducedMotion] =
    useState(() =>
      typeof window !== "undefined"
        ? window.matchMedia(
            "(prefers-reduced-motion: reduce)"
          ).matches
        : false
    );

  /**
   * Track reduced-motion preference dynamically.
   */
  useEffect(() => {
    const mediaQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    function handleMotionChange() {
      setPrefersReducedMotion(
        mediaQuery.matches
      );
    }

    handleMotionChange();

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
   * Position the highlight over the active link.
   *
   * Measurements use local layout coordinates,
   * so the header's spring transform does not
   * affect the highlight position.
   */
  const measureHighlight = useCallback(
    (animate = false) => {
      const activeElement =
        linkRefs.current[activeId];

      const highlight =
        highlightRef.current;

      const navList =
        navListRef.current;

      if (!highlight || !navList) return;

      // Ignore hidden desktop/mobile navigation.
      if (
        !activeElement ||
        navList.offsetWidth === 0 ||
        activeElement.offsetWidth === 0
      ) {
        highlight.style.opacity = "0";

        hasMeasuredRef.current = false;

        return;
      }

      const nextLeft =
        activeElement.offsetLeft;

      const nextWidth =
        activeElement.offsetWidth;

      const shouldAnimate =
        animate &&
        hasMeasuredRef.current &&
        !prefersReducedMotion;

      highlight.style.transitionDuration =
        shouldAnimate
          ? "380ms"
          : "0ms";

      highlight.style.width =
        `${nextWidth}px`;

      highlight.style.transform =
        `translate3d(${nextLeft}px, 0, 0)`;

      highlight.style.opacity = "1";

      hasMeasuredRef.current = true;
    },
    [activeId, prefersReducedMotion]
  );

  /**
   * Measure before paint when the active link changes.
   *
   * The gold highlight slides between links rather
   * than creating a separate highlight for each link.
   */
  useLayoutEffect(() => {
    measureHighlight(true);
  }, [
    measureHighlight,
    activeId,
    isDark,
    variant,
    sections,
  ]);

  /**
   * Re-measure immediately when the header
   * switches between expanded and condensed states.
   */
  useLayoutEffect(() => {
    measureHighlight(false);
  }, [condensed, measureHighlight]);

  /**
   * Keep the highlight aligned during container
   * resizing, font loading and header transitions.
   */
  useEffect(() => {
    let active = true;
    let frame = null;

    function handleMeasure() {
      if (!active || frame !== null) {
        return;
      }

      frame = requestAnimationFrame(() => {
        frame = null;

        if (active) {
          measureHighlight(false);
        }
      });
    }

    window.addEventListener(
      "resize",
      handleMeasure
    );

    window.addEventListener(
      HEADER_RESIZE_EVENT,
      handleMeasure
    );

    let resizeObserver = null;

    if (
      typeof ResizeObserver !== "undefined" &&
      navListRef.current
    ) {
      resizeObserver = new ResizeObserver(
        handleMeasure
      );

      resizeObserver.observe(
        navListRef.current
      );

      if (scrollContainerRef.current) {
        resizeObserver.observe(
          scrollContainerRef.current
        );
      }

      // Observe individual links because font
      // weights and padding can change their widths.
      Object.values(linkRefs.current).forEach(
        (element) => {
          if (element) {
            resizeObserver.observe(element);
          }
        }
      );
    }

    const fontSet = document.fonts;

    if (fontSet) {
      fontSet.ready.then(handleMeasure);

      fontSet.addEventListener(
        "loadingdone",
        handleMeasure
      );
    }

    return () => {
      active = false;

      window.removeEventListener(
        "resize",
        handleMeasure
      );

      window.removeEventListener(
        HEADER_RESIZE_EVENT,
        handleMeasure
      );

      resizeObserver?.disconnect();

      fontSet?.removeEventListener(
        "loadingdone",
        handleMeasure
      );

      if (frame !== null) {
        cancelAnimationFrame(frame);
      }
    };
  }, [measureHighlight, sections]);

  /**
   * Center the active mobile navigation link.
   *
   * Only the navigation strip scrolls horizontally.
   * The main document remains unaffected.
   */
  const centerActiveLink = useCallback(
    (animate = true) => {
      if (!isMobile) return;

      const container =
        scrollContainerRef.current;

      const activeElement =
        linkRefs.current[activeId];

      if (
        !container ||
        !activeElement ||
        container.clientWidth === 0
      ) {
        return;
      }

      const targetLeft =
        activeElement.offsetLeft -
        (
          container.clientWidth -
          activeElement.offsetWidth
        ) / 2;

      const maximumScroll = Math.max(
        0,
        container.scrollWidth -
          container.clientWidth
      );

      const nextLeft = Math.min(
        maximumScroll,
        Math.max(0, targetLeft)
      );

      container.scrollTo({
        left: nextLeft,
        behavior:
          prefersReducedMotion || !animate
            ? "instant"
            : "smooth",
      });
    },
    [
      activeId,
      isMobile,
      prefersReducedMotion,
    ]
  );

  /**
   * Auto-scroll when a new section becomes active.
   */
  useEffect(() => {
    centerActiveLink(true);
  }, [centerActiveLink]);

  /**
   * Recenter after responsive layout changes.
   */
  useEffect(() => {
    function handleResize() {
      centerActiveLink(false);
    }

    window.addEventListener(
      "resize",
      handleResize
    );

    window.addEventListener(
      HEADER_RESIZE_EVENT,
      handleResize
    );

    return () => {
      window.removeEventListener(
        "resize",
        handleResize
      );

      window.removeEventListener(
        HEADER_RESIZE_EVENT,
        handleResize
      );
    };
  }, [centerActiveLink]);

  /**
   * Scroll to the selected section.
   *
   * The existing scroll-spy hook temporarily locks
   * the active section during smooth scrolling.
   */
  function handleLinkClick(event, sectionId) {
    event.preventDefault();

    const targetElement =
      document.getElementById(sectionId);

    if (!targetElement) return;

    onSelect?.(sectionId);

    targetElement.scrollIntoView({
      behavior: prefersReducedMotion
        ? "instant"
        : "smooth",
      block: "start",
    });
  }

  return (
    <nav
      ref={scrollContainerRef}
      aria-label={
        isMobile
          ? "Mobile section navigation"
          : "Primary sections"
      }
      style={{
        fontFamily:
          "'Space Grotesk', sans-serif",
      }}
      className={
        isMobile
          ? `
            relative
            w-full max-w-full min-w-0
            overflow-x-auto
            overscroll-x-contain
            [scrollbar-width:none]
            [-ms-overflow-style:none]
            [&::-webkit-scrollbar]:hidden
          `
          : `
            flex items-center
            min-w-0
          `
      }
    >
      <div
        ref={navListRef}
        className={`
          relative flex items-center

          ${
            isMobile
              ? `
                w-max min-w-full
                gap-1 px-1
                ${
                  condensed
                    ? "py-1"
                    : "py-1.5"
                }
              `
              : `
                gap-1 xl:gap-2
                py-1
              `
          }
        `}
      >
        {/* Shared gold sliding highlight. */}
        <span
          ref={highlightRef}
          aria-hidden="true"
          style={{
            width: "0px",
            transform: "translate3d(0, 0, 0)",
            opacity: 0,
            transitionProperty:
              "transform, width, opacity",
            transitionDuration: "0ms",
            transitionTimingFunction:
              "cubic-bezier(0.22, 1, 0.36, 1)",
          }}
          className={`
            pointer-events-none
            absolute left-0
            top-1 bottom-1
            rounded-full border
            will-change-transform

            ${
              isDark
                ? `
                  border-[#D4AF37]/55
                  bg-[#D4AF37]/[0.14]
                  shadow-[0_0_16px_rgba(212,175,55,0.12)]
                `
                : `
                  border-[#9E7B1E]/55
                  bg-[#D4AF37]/20
                  shadow-[0_0_12px_rgba(140,113,48,0.1)]
                `
            }
          `}
        />

        {/* Website section links. */}
        {sections.map((section) => {
          const isActive =
            section.id === activeId;

          return (
            <a
              key={section.id}
              ref={(node) => {
                if (node) {
                  linkRefs.current[section.id] =
                    node;
                } else {
                  delete linkRefs.current[
                    section.id
                  ];
                }
              }}
              href={`#${section.id}`}
              aria-current={
                isActive
                  ? "location"
                  : undefined
              }
              onClick={(event) =>
                handleLinkClick(
                  event,
                  section.id
                )
              }
              className={`
                relative z-10 shrink-0
                whitespace-nowrap
                rounded-full uppercase

                transition-colors duration-200
                motion-reduce:transition-none

                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-[#D4AF37]
                focus-visible:ring-inset

                ${
                  isMobile
                    ? `
                      px-3
                      text-[10px]
                      tracking-[0.18em]
                      ${
                        condensed
                          ? "py-1"
                          : "py-1.5"
                      }
                    `
                    : `
                      px-2 xl:px-3.5
                      py-1.5
                      text-[10px] xl:text-[11px]
                      tracking-[0.12em]
                      xl:tracking-[0.2em]
                    `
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