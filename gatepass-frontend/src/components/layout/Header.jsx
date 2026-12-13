/**
 * GatePass 2FA — Floating navigation header.
 *
 * Provides persistent rounded navigation, spring-based
 * scroll movement, responsive section links, themes,
 * photograph uploads and account controls.
 */

import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
} from "react";

import {
  Upload,
  Sun,
  Moon,
  User,
} from "lucide-react";

import useActiveSection from "../../hooks/useActiveSection.js";
import SectionNav from "./SectionNav.jsx";

// Website navigation sections.
const NAV_SECTIONS = [
  { id: "hero", label: "Home" },
  { id: "concert-info", label: "Event" },
  { id: "verify-pass", label: "Verify Pass" },
  { id: "digital-pass", label: "Digital Pass" },
  { id: "the-experience", label: "Experience" },
];

const SECTION_IDS = NAV_SECTIONS.map(
  (section) => section.id
);

// Event used to synchronize navigation measurements.
const HEADER_RESIZE_EVENT = "gatepass:header-resized";

// Spring animation settings.
const MAX_LAG = 8;
const SPRING_STIFFNESS = 0.065;
const SPRING_DAMPING = 0.72;

/**
 * Restrict a number to a specified range.
 */
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/**
 * Detect the user's reduced-motion preference.
 */
function useReducedMotion() {
  const [reducedMotion, setReducedMotion] = useState(
    () =>
      typeof window !== "undefined"
        ? window.matchMedia(
            "(prefers-reduced-motion: reduce)"
          ).matches
        : false
  );

  useEffect(() => {
    const query = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    function updatePreference() {
      setReducedMotion(query.matches);
    }

    updatePreference();

    query.addEventListener("change", updatePreference);

    return () => {
      query.removeEventListener("change", updatePreference);
    };
  }, []);

  return reducedMotion;
}

/**
 * Notify the navigation that the header has resized.
 */
function notifyHeaderResize() {
  window.dispatchEvent(
    new Event(HEADER_RESIZE_EVENT)
  );
}

/**
 * Scroll smoothly to a website section.
 */
function scrollToSection(sectionId) {
  const target = document.getElementById(sectionId);

  if (!target) return;

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  target.scrollIntoView({
    behavior: reducedMotion ? "instant" : "smooth",
    block: "start",
  });
}

/**
 * Manage header condensation and spring movement.
 *
 * Animation frames update the DOM directly,
 * avoiding unnecessary React re-renders.
 */
function useFloatingHeader(
  shellRef,
  panelRef,
  reducedMotion
) {
  const [isCondensed, setIsCondensed] = useState(false);

  const condensedRef = useRef(false);

  /**
   * Condense the header after passing the hero section.
   */
  useEffect(() => {
    let frame = null;

    const hero = document.getElementById("hero");

    function updateCondensation() {
      frame = null;

      const shell = shellRef.current;

      if (!shell) return;

      const headerBottom =
        shell.getBoundingClientRect().bottom;

      const heroBottom =
        hero?.getBoundingClientRect().bottom;

      let nextCondensed = condensedRef.current;

      if (window.scrollY <= 8) {
        nextCondensed = false;
      } else if (typeof heroBottom === "number") {
        if (
          !condensedRef.current &&
          heroBottom <= headerBottom
        ) {
          nextCondensed = true;
        } else if (
          condensedRef.current &&
          heroBottom > headerBottom + 32
        ) {
          nextCondensed = false;
        }
      } else {
        nextCondensed =
          window.scrollY > window.innerHeight;
      }

      if (nextCondensed !== condensedRef.current) {
        condensedRef.current = nextCondensed;
        setIsCondensed(nextCondensed);
      }
    }

    function scheduleUpdate() {
      if (frame !== null) return;

      frame = requestAnimationFrame(updateCondensation);
    }

    updateCondensation();

    window.addEventListener(
      "scroll",
      scheduleUpdate,
      { passive: true }
    );

    window.addEventListener("resize", scheduleUpdate);

    let observer = null;

    if (
      hero &&
      typeof ResizeObserver !== "undefined"
    ) {
      observer = new ResizeObserver(scheduleUpdate);
      observer.observe(hero);
    }

    return () => {
      window.removeEventListener(
        "scroll",
        scheduleUpdate
      );

      window.removeEventListener(
        "resize",
        scheduleUpdate
      );

      observer?.disconnect();

      if (frame !== null) {
        cancelAnimationFrame(frame);
      }
    };
  }, [shellRef]);

  /**
   * Apply damped spring movement to the floating panel.
   */
  useEffect(() => {
    const panel = panelRef.current;

    if (!panel) return;

    panel.style.transform = "translate3d(0, 0, 0)";

    if (reducedMotion) return;

    let frame = null;
    let position = 0;
    let velocity = 0;

    let lastScrollY = window.scrollY;
    let lastScrollTime = performance.now();
    let lastFrameTime = 0;

    // Apply GPU-friendly vertical movement.
    function applyTransform() {
      panel.style.transform =
        `translate3d(0, ${position.toFixed(3)}px, 0)`;
    }

    // Calculate spring movement for each animation frame.
    function animate(timestamp) {
      const deltaTime = lastFrameTime
        ? clamp(
            (timestamp - lastFrameTime) / 16.67,
            0.25,
            2
          )
        : 1;

      lastFrameTime = timestamp;

      const force = -position * SPRING_STIFFNESS;

      velocity += force * deltaTime;

      velocity *= Math.pow(
        SPRING_DAMPING,
        deltaTime
      );

      position += velocity * deltaTime;

      position = clamp(
        position,
        -MAX_LAG,
        MAX_LAG
      );

      // Stop the animation once the spring settles.
      if (
        Math.abs(position) < 0.08 &&
        Math.abs(velocity) < 0.08
      ) {
        position = 0;
        velocity = 0;

        applyTransform();

        frame = null;
        lastFrameTime = 0;

        return;
      }

      applyTransform();

      frame = requestAnimationFrame(animate);
    }

    // Convert scrolling speed into a spring impulse.
    function handleScroll() {
      const currentY = window.scrollY;
      const currentTime = performance.now();

      const elapsed = Math.max(
        8,
        currentTime - lastScrollTime
      );

      const distance = currentY - lastScrollY;

      lastScrollY = currentY;
      lastScrollTime = currentTime;

      // Keep the expanded header stable.
      if (!condensedRef.current) {
        position = 0;
        velocity = 0;

        if (frame !== null) {
          cancelAnimationFrame(frame);
          frame = null;
        }

        lastFrameTime = 0;

        applyTransform();

        return;
      }

      const scrollVelocity = distance / elapsed;

      const impulse = clamp(
        -scrollVelocity * 1.8,
        -2.5,
        2.5
      );

      velocity = clamp(
        velocity + impulse,
        -4,
        4
      );

      if (frame === null) {
        frame = requestAnimationFrame(animate);
      }
    }

    // Reset animation when the browser tab becomes hidden.
    function handleVisibilityChange() {
      if (!document.hidden) {
        lastScrollY = window.scrollY;
        lastScrollTime = performance.now();
        return;
      }

      if (frame !== null) {
        cancelAnimationFrame(frame);
        frame = null;
      }

      position = 0;
      velocity = 0;
      lastFrameTime = 0;

      applyTransform();
    }

    window.addEventListener(
      "scroll",
      handleScroll,
      { passive: true }
    );

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      window.removeEventListener(
        "scroll",
        handleScroll
      );

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );

      if (frame !== null) {
        cancelAnimationFrame(frame);
      }

      panel.style.transform =
        "translate3d(0, 0, 0)";
    };
  }, [panelRef, reducedMotion]);

  /**
   * Measure header height and update section offsets.
   */
  useLayoutEffect(() => {
    const shell = shellRef.current;
    const panel = panelRef.current;

    const app = document.getElementById("gatepass-app");

    if (!shell || !panel || !app) return;

    function updateOffset() {
      const shellHeight =
        shell.getBoundingClientRect().height;

      const offset = Math.ceil(
        shellHeight + MAX_LAG + 12
      );

      app.style.setProperty(
        "--gatepass-header-offset",
        `${offset}px`
      );
    }

    function handleTransitionEnd() {
      updateOffset();
      notifyHeaderResize();
    }

    updateOffset();

    let observer = null;

    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(updateOffset);

      observer.observe(shell);
      observer.observe(panel);
    }

    window.addEventListener(
      "resize",
      handleTransitionEnd
    );

    panel.addEventListener(
      "transitionend",
      handleTransitionEnd
    );

    return () => {
      observer?.disconnect();

      window.removeEventListener(
        "resize",
        handleTransitionEnd
      );

      panel.removeEventListener(
        "transitionend",
        handleTransitionEnd
      );

      app.style.removeProperty(
        "--gatepass-header-offset"
      );
    };
  }, [shellRef, panelRef]);

  /**
   * Synchronize the sliding highlight after resizing.
   */
  useEffect(() => {
    if (reducedMotion) {
      notifyHeaderResize();
      return;
    }

    const timer = window.setTimeout(
      notifyHeaderResize,
      340
    );

    return () => {
      window.clearTimeout(timer);
    };
  }, [isCondensed, reducedMotion]);

  return isCondensed;
}

/**
 * Main website navigation header.
 */
export function Header({
  isDark,
  setTheme,
  photoInputRef,
  handlePhotoUpload,
  resolvedPhotos = {},
  setAdminDrawerOpen,
  user,
  isAdmin,
  onLogin,
  onLogout,
  authLoading,
}) {
  const shellRef = useRef(null);
  const panelRef = useRef(null);

  const reducedMotion = useReducedMotion();

  const { activeId, selectSection } =
    useActiveSection(SECTION_IDS);

  const isCondensed = useFloatingHeader(
    shellRef,
    panelRef,
    reducedMotion
  );

  // Count loaded concert photographs.
  const photoCount =
    Object.keys(resolvedPhotos).length;

  // Generate the authenticated user's avatar initial.
  const avatarInitial = (
    user?.email ||
    user?.username ||
    ""
  )
    .trim()
    .charAt(0)
    .toUpperCase();

  const accountLabel = authLoading
    ? "Loading account"
    : isAdmin
      ? `Gate Admin (${user?.email || "Account"})`
      : user
        ? `My Pass (${user?.email || "Account"})`
        : "Sign in";

  // Switch between dark and light themes.
  function toggleTheme() {
    setTheme((previous) =>
      previous === "dark" ? "light" : "dark"
    );
  }

  // Open the appropriate account interface.
  function handleAccountClick() {
    if (isAdmin) {
      setAdminDrawerOpen(true);
    } else if (user) {
      selectSection("digital-pass");
      scrollToSection("digital-pass");
    } else {
      onLogin();
    }
  }

  // Open the hidden photograph picker.
  function openPhotoPicker() {
    photoInputRef.current?.click();
  }

  // Return to the hero section.
  function handleBrandClick(event) {
    event.preventDefault();

    selectSection("hero");
    scrollToSection("hero");
  }

  return (
    <header
      ref={shellRef}
      id="gatepass-header"
      style={{
        paddingTop: "env(safe-area-inset-top, 0px)",
      }}
      className="
        sticky top-0 z-[80]
        w-full min-w-0
        pointer-events-none
      "
    >
      {/* Reserve space to prevent layout shifting. */}
      <div
        className="
          relative flow-root
          min-h-[120px]
          lg:min-h-[84px]
        "
      >
        {/* Permanently rounded floating header. */}
        <div
          ref={panelRef}
          data-condensed={isCondensed}
          className={`
            pointer-events-auto
            relative min-w-0

            rounded-[24px]
            lg:rounded-full

            border

            transition-[margin,border-radius,background-color,border-color,box-shadow,backdrop-filter]
            duration-300
            ease-out
            motion-reduce:transition-none

            ${
              isCondensed
                ? `
                  mx-2 sm:mx-4
                  mt-2
                  backdrop-blur-2xl
                `
                : `
                  mx-3 sm:mx-6
                  mt-3
                  backdrop-blur-md
                `
            }

            ${
              isCondensed
                ? isDark
                  ? `
                    bg-[#050505]/[0.92]
                    border-[#D4AF37]/45
                    shadow-[0_10px_30px_rgba(0,0,0,0.45)]
                  `
                  : `
                    bg-[#FAF6EE]/95
                    border-[#8C7130]/50
                    shadow-[0_10px_28px_rgba(20,17,14,0.08)]
                  `
                : isDark
                  ? `
                    bg-[#050505]/80
                    border-[#8C7130]/30
                    shadow-[0_4px_20px_rgba(0,0,0,0.2)]
                  `
                  : `
                    bg-[#FAF6EE]/85
                    border-[#8C7130]/30
                    shadow-[0_4px_20px_rgba(20,17,14,0.05)]
                  `
            }
          `}
        >
          {/* Main navigation row. */}
          <div
            className={`
              max-w-6xl mx-auto
              min-w-0

              px-2.5 sm:px-5 xl:px-8

              flex items-center
              justify-between gap-2

              transition-[min-height,padding]
              duration-300
              motion-reduce:transition-none

              ${
                isCondensed
                  ? "min-h-[48px] py-1"
                  : "min-h-16 py-2"
              }
            `}
          >
            {/* Concert branding. */}
            <a
              href="#hero"
              onClick={handleBrandClick}
              className="
                flex items-center
                gap-1.5 sm:gap-3
                group min-w-0
              "
            >
              <span
                className="
                  w-2 h-2 rotate-45 shrink-0
                  border border-[#D4AF37]
                  bg-[#D4AF37]/30
                  group-hover:bg-[#D4AF37]
                  transition
                "
              />

              <span
                style={{
                  fontFamily:
                    "'Space Grotesk', sans-serif",
                }}
                className={`
                  text-[10px] sm:text-sm
                  font-semibold

                  tracking-[0.10em]
                  sm:tracking-[0.18em]
                  xl:tracking-[0.26em]

                  uppercase whitespace-nowrap
                  truncate

                  ${
                    isDark
                      ? "text-[#F5F1E8]"
                      : "text-[#14110E]"
                  }
                `}
              >
                THE WEEKND{" "}

                <span className="text-[#D4AF37]">
                  //
                </span>{" "}

                XO
              </span>
            </a>

            {/* Desktop sliding navigation. */}
            <div
              className="
                hidden lg:flex
                items-center min-w-0
              "
            >
              <SectionNav
                sections={NAV_SECTIONS}
                activeId={activeId}
                onSelect={selectSection}
                isDark={isDark}
                variant="desktop"
                condensed={isCondensed}
              />
            </div>

            {/* Header controls. */}
            <div
              className="
                flex items-center
                gap-1 sm:gap-2
                shrink-0
              "
            >
              {/* Hidden photograph input. */}
              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handlePhotoUpload}
                className="hidden"
              />

              {/* Photograph upload button. */}
              <button
                type="button"
                onClick={openPhotoPicker}
                aria-label="Upload concert photographs"
                title={
                  photoCount > 0
                    ? `Upload concert photographs (${photoCount}/8 loaded)`
                    : "Upload concert photographs"
                }
                className={`
                  w-8 h-8 rounded-full border

                  inline-flex items-center
                  justify-center shrink-0

                  transition

                  ${
                    photoCount > 0
                      ? "border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]"
                      : isDark
                        ? "border-[#8C7130]/45 bg-[#101010]/90 text-[#F5F1E8]/80 hover:border-[#D4AF37]"
                        : "border-[#8C7130]/50 bg-[#F1E9D8] text-[#14110E] hover:border-[#9E7B1E]"
                  }
                `}
              >
                <Upload
                  className="
                    w-3.5 h-3.5
                    text-[#D4AF37]
                  "
                />
              </button>

              {/* Theme switching button. */}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={
                  isDark
                    ? "Switch to Light Champagne theme"
                    : "Switch to Dark Obsidian theme"
                }
                title={
                  isDark
                    ? "Switch to light mode"
                    : "Switch to dark mode"
                }
                className={`
                  w-8 h-8 rounded-full border

                  inline-flex items-center
                  justify-center shrink-0

                  transition

                  ${
                    isDark
                      ? "border-[#8C7130]/45 bg-[#101010]/90 text-[#F2D88A] hover:border-[#D4AF37]"
                      : "border-[#8C7130]/50 bg-[#F1E9D8] text-[#14110E] hover:border-[#9E7B1E]"
                  }
                `}
              >
                {isDark ? (
                  <Sun
                    className="
                      w-3.5 h-3.5
                      text-[#D4AF37]
                    "
                  />
                ) : (
                  <Moon
                    className="
                      w-3.5 h-3.5
                      text-[#9E7B1E]
                    "
                  />
                )}
              </button>

              {/* Account and administrator button. */}
              <button
                type="button"
                disabled={authLoading}
                onClick={handleAccountClick}
                aria-label={accountLabel}
                title={accountLabel}
                className={`
                  w-8 h-8 rounded-full border

                  text-[11px]
                  font-mono font-semibold

                  inline-flex items-center
                  justify-center

                  transition shrink-0

                  disabled:opacity-50
                  disabled:cursor-not-allowed

                  ${
                    user
                      ? "border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37] hover:bg-[#D4AF37]/25"
                      : isDark
                        ? "border-[#8C7130]/45 hover:border-[#D4AF37] bg-[#101010]/90 text-[#F2D88A]"
                        : "border-[#8C7130]/55 hover:border-[#9E7B1E] bg-[#14110E] text-[#F2D88A]"
                  }
                `}
              >
                {user && avatarInitial ? (
                  <span>{avatarInitial}</span>
                ) : (
                  <User
                    className={`
                      w-3.5 h-3.5
                      text-[#D4AF37]

                      ${
                        authLoading
                          ? "animate-pulse motion-reduce:animate-none"
                          : ""
                      }
                    `}
                  />
                )}
              </button>

              {/* Authenticated sign-out button. */}
              {user && (
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={onLogout}
                  aria-label="Sign out"
                  className="
                    h-8 px-1.5 sm:px-3

                    rounded-full
                    border border-[#8C7130]/45

                    text-[#D4AF37]
                    font-mono
                    text-[9px] sm:text-[11px]

                    whitespace-nowrap

                    hover:border-[#D4AF37]
                    disabled:opacity-50

                    transition shrink-0
                  "
                >
                  SIGN OUT
                </button>
              )}
            </div>
          </div>

          {/* Mobile navigation with rounded bottom edges. */}
          <div
            className={`
              lg:hidden
              min-w-0

              border-t
              rounded-b-[24px]

              px-2 sm:px-3

              ${
                isDark
                  ? "border-[#8C7130]/20 bg-[#050505]/70"
                  : "border-[#8C7130]/20 bg-[#FAF6EE]/80"
              }
            `}
          >
            <SectionNav
              sections={NAV_SECTIONS}
              activeId={activeId}
              onSelect={selectSection}
              isDark={isDark}
              variant="mobile"
              condensed={isCondensed}
            />
          </div>
        </div>
      </div>
    </header>
  );
}

export default Header;