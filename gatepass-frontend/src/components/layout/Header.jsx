/**
 * GatePass 2FA — Floating navigation header.
 *
 * Provides persistent rounded navigation, stationary
 * positioning, responsive section links, themes,
 * and account controls.
 */

import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
} from "react";

import {
 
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
 * Keep the header stationary while scrolling.
 *
 * Measures the header height to maintain correct
 * navigation offsets without spring animations.
 */
function useFloatingHeader(
  shellRef,
  panelRef,
  reducedMotion
) {
  useLayoutEffect(() => {
    const shell = shellRef.current;
    const panel = panelRef.current;
    const app = document.getElementById("gatepass-app");

    if (!shell || !panel || !app) return;

    // Prevent any spring movement.
    panel.style.transform = "none";

    // Maintain correct section navigation offsets.
    function updateOffset() {
      const height =
        shell.getBoundingClientRect().height;

      app.style.setProperty(
        "--gatepass-header-offset",
        `${Math.ceil(height + 12)}px`
      );

      notifyHeaderResize();
    }

    updateOffset();

    let observer = null;

    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(updateOffset);

      observer.observe(shell);
      observer.observe(panel);
    }

    window.addEventListener("resize", updateOffset);

    return () => {
      observer?.disconnect();

      window.removeEventListener(
        "resize",
        updateOffset
      );

      app.style.removeProperty(
        "--gatepass-header-offset"
      );
    };
  }, [shellRef, panelRef]);

  // Permanently maintain the compact header layout.
  return true;
}

/**
 * Main website navigation header.
 */
export function Header({
  isDark,
  setTheme,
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
    if (user) {
      selectSection("digital-pass");
      scrollToSection("digital-pass");
    } else {
      onLogin();
    }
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

      {/* Separate administrator-only pill below the navigation. */}
      {user && isAdmin && (
        <div className="flex justify-end px-2 sm:px-24 pb-2">
          <button
            type="button"
            disabled={authLoading}
            onClick={() => setAdminDrawerOpen(true)}
            aria-label="Open Gate Operations"
            className={`
              pointer-events-auto inline-flex items-center justify-center
              min-h-10 px-4 sm:px-6 rounded-full border border-[#D4AF37]/70
              text-xs font-semibold tracking-wider whitespace-nowrap
              backdrop-blur-xl shadow-md transition-colors
              focus-visible:outline focus-visible:outline-2
              focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]
              disabled:opacity-50 disabled:cursor-not-allowed
              ${isDark
                ? "bg-[#101010]/90 text-[#F2D88A] hover:bg-[#292313]"
                : "bg-[#FAF6EE]/95 text-[#705719] hover:bg-[#F1E9D8]"}
            `}
          >
            Gate Operations
          </button>
        </div>
      )}
    </header>
  );
}

export default Header;