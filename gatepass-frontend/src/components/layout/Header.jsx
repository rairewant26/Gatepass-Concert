/**
 * GatePass 2FA — Navigation and account controls.
 *
 * Provides sticky section navigation with scroll-spy highlighting,
 * mobile scrollable pill navigation, theme switching, photo uploads
 * and account / administrator access.
 */

import React from "react";

import {
  Upload,
  Sun,
  Moon,
  User,
} from "lucide-react";

import useActiveSection
  from "../../hooks/useActiveSection.js";

import SectionNav from "./SectionNav.jsx";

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
  const { activeId, selectSection } =
    useActiveSection(SECTION_IDS);

  const isCondensed = activeId !== "hero";

  // Count the currently loaded concert photographs.
  const photoCount =
    Object.keys(resolvedPhotos).length;

  // Derive a single-character avatar initial when signed in.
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

  // Open the administrator dashboard or login dialog.
  function handleAccountClick() {
    if (isAdmin) {
      setAdminDrawerOpen(true);
    } else if (user) {
      selectSection("digital-pass");

      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      document
        .getElementById("digital-pass")
        ?.scrollIntoView({
          behavior: prefersReducedMotion
            ? "auto"
            : "smooth",
        });
    } else {
      onLogin();
    }
  }

  // Open the hidden photograph file picker.
  function openPhotoPicker() {
    photoInputRef.current?.click();
  }

  // Smooth-scroll to the top hero section when clicking the brand.
  function handleBrandClick(event) {
    event.preventDefault();

    selectSection("hero");

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    document
      .getElementById("hero")
      ?.scrollIntoView({
        behavior: prefersReducedMotion
          ? "auto"
          : "smooth",
        block: "start",
      });
  }

  return (
    <header
      className={`
        sticky top-0 z-40 border-b
        transition-all duration-300
        ${
          isCondensed
            ? isDark
              ? "bg-[#050505]/92 backdrop-blur-xl border-[#8C7130]/45 shadow-[0_10px_30px_rgba(0,0,0,0.45)]"
              : "bg-[#FAF6EE]/95 backdrop-blur-xl border-[#8C7130]/50 shadow-[0_10px_28px_rgba(20,17,14,0.08)]"
            : isDark
              ? "bg-[#050505]/80 backdrop-blur-md border-[#8C7130]/25"
              : "bg-[#FAF6EE]/85 backdrop-blur-md border-[#8C7130]/30"
        }
      `}
    >
      <div
        className={`
          max-w-6xl mx-auto
          px-3 sm:px-8
          flex items-center
          justify-between gap-2
          transition-all duration-300
          ${
            isCondensed
              ? "min-h-14 py-1.5"
              : "min-h-16 py-2"
          }
        `}
      >
        {/* Concert branding */}
        <a
          href="#hero"
          onClick={handleBrandClick}
          className="flex items-center gap-2 sm:gap-3 group shrink-0 min-w-0"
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
              text-[11px] sm:text-sm
              font-semibold
              tracking-[0.18em] sm:tracking-[0.26em]
              uppercase whitespace-nowrap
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

        {/* Desktop sliding navigation */}
        <div className="hidden md:flex items-center">
          <SectionNav
            sections={NAV_SECTIONS}
            activeId={activeId}
            onSelect={selectSection}
            isDark={isDark}
            variant="desktop"
          />
        </div>

        {/* Header controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">

          {/* Hidden photograph input */}
          <input
            ref={photoInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={handlePhotoUpload}
            className="hidden"
          />

          {/* Photograph upload button */}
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
              inline-flex items-center justify-center
              transition shrink-0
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

          {/* Theme switching button */}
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
              inline-flex items-center justify-center
              transition shrink-0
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

          {/* Account and administrator avatar */}
          <button
            type="button"
            disabled={authLoading}
            onClick={handleAccountClick}
            aria-label={accountLabel}
            title={accountLabel}
            className={`
              w-8 h-8 rounded-full border
              text-[11px] font-mono font-semibold
              inline-flex items-center justify-center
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
                  ${authLoading ? "animate-pulse" : ""}
                `}
              />
            )}
          </button>

          {/* Only authenticated users can sign out. */}
          {user && (
            <button
              type="button"
              disabled={authLoading}
              onClick={onLogout}
              className="
                h-8 px-2.5 sm:px-3 border
                border-[#8C7130]/45
                text-[#D4AF37]
                font-mono text-[10px] sm:text-[11px]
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

      {/* Mobile scrollable pill navigation */}
      <div
        className={`
          md:hidden border-t px-3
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
        />
      </div>
    </header>
  );
}

export default Header;
