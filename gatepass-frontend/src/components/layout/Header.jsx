/**
 * GatePass 2FA — Navigation and account controls.
 *
 * Provides navigation, theme switching, photo uploads,
 * ambient audio controls and administrator access.
 */

import React from "react";

import {
  Upload,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  SlidersHorizontal,
} from "lucide-react";

export function Header({
  isDark,
  setTheme,
  photoInputRef,
  handlePhotoUpload,
  resolvedPhotos = {},
  toggleAmbient,
  ambientOn,
  setAdminDrawerOpen,
  user,
  isAdmin,
  onLogin,
  onLogout,
  authLoading,
}) {
  // Count the currently loaded concert photographs.
  const photoCount =
    Object.keys(resolvedPhotos).length;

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
      document
        .getElementById("digital-pass")
        ?.scrollIntoView({ behavior: "smooth" });
    } else {
      onLogin();
    }
  }

  // Open the hidden photograph file picker.
  function openPhotoPicker() {
    photoInputRef.current?.click();
  }

  return (
    <header
      className={`
        sticky top-0 z-40
        backdrop-blur-md border-b
        transition-colors duration-300
        ${
          isDark
            ? "bg-[#050505]/80 border-[#8C7130]/25"
            : "bg-[#FAF6EE]/85 border-[#8C7130]/30"
        }
      `}
    >
      <div
        className="
          max-w-6xl mx-auto
          px-4 sm:px-8
          min-h-16 py-2
          flex flex-wrap items-center
          justify-between gap-3
        "
      >
        {/* Concert branding */}
        <a
          href="#hero"
          className="flex items-center gap-3 group"
        >
          <span
            className="
              w-2 h-2 rotate-45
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
              text-xs sm:text-sm
              font-semibold
              tracking-[0.26em]
              uppercase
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

        {/* Desktop navigation */}
        <nav
          aria-label="Primary sections"
          className={`
            hidden md:flex items-center gap-8
            text-[11px] tracking-[0.24em]
            uppercase
            ${
              isDark
                ? "text-[#F5F1E8]/65"
                : "text-[#14110E]/70"
            }
          `}
          style={{
            fontFamily:
              "'Space Grotesk', sans-serif",
          }}
        >
          <a
            href="#concert-info"
            className="hover:text-[#D4AF37] transition"
          >
            Event
          </a>

          <a
            href="#verify-pass"
            className="hover:text-[#D4AF37] transition"
          >
            Verify Pass
          </a>

          <a
            href="#digital-pass"
            className="hover:text-[#D4AF37] transition"
          >
            Digital Pass
          </a>

          <a
            href="#the-experience"
            className="hover:text-[#D4AF37] transition"
          >
            Experience
          </a>
        </nav>

        {/* Header controls */}
        <div className="flex flex-wrap items-center gap-2">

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
            aria-label="Load concert photographs"
            title="Load local 1_2.jpg to 8_2.jpg photographs"
            className={`
              h-9 px-3 border
              text-[11px] font-mono
              tracking-wider uppercase
              inline-flex items-center gap-1.5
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

            <span className="hidden sm:inline">
              {photoCount > 0
                ? `PHOTOS (${photoCount}/8)`
                : "LOAD PHOTOS"}
            </span>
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
            className={`
              h-9 px-3 border
              text-[11px] font-mono
              tracking-wider uppercase
              inline-flex items-center gap-1.5
              transition
              ${
                isDark
                  ? "border-[#8C7130]/45 bg-[#101010]/90 text-[#F2D88A] hover:border-[#D4AF37]"
                  : "border-[#8C7130]/50 bg-[#F1E9D8] text-[#14110E] hover:border-[#9E7B1E]"
              }
            `}
          >
            {isDark ? (
              <>
                <Sun
                  className="
                    w-3.5 h-3.5
                    text-[#D4AF37]
                  "
                />

                <span>LIGHT</span>
              </>
            ) : (
              <>
                <Moon
                  className="
                    w-3.5 h-3.5
                    text-[#9E7B1E]
                  "
                />

                <span>DARK</span>
              </>
            )}
          </button>

          {/* Ambient audio button */}
          <button
            type="button"
            onClick={toggleAmbient}
            aria-pressed={ambientOn}
            aria-label={
              ambientOn
                ? "Mute ambient soundscape"
                : "Enable ambient soundscape"
            }
            className={`
              h-9 px-3 border
              text-[11px] font-mono
              tracking-wider uppercase
              inline-flex items-center gap-1.5
              transition
              ${
                ambientOn
                  ? "border-[#D4AF37] text-[#D4AF37] bg-[#D4AF37]/10"
                  : isDark
                    ? "border-[#8C7130]/35 text-[#F5F1E8]/60 hover:text-[#F5F1E8] hover:border-[#8C7130]"
                    : "border-[#8C7130]/40 text-[#14110E]/70 hover:text-[#14110E]"
              }
            `}
          >
            {ambientOn ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}

            <span className="hidden sm:inline">
              {ambientOn ? "SOUND ON" : "SOUND"}
            </span>
          </button>

          {/* Account and administrator access */}
          <button
            type="button"
            disabled={authLoading}
            onClick={handleAccountClick}
            className={`
              h-9 px-3.5 border
              text-[11px] font-mono
              tracking-widest uppercase
              inline-flex items-center gap-2
              transition
              disabled:opacity-50
              disabled:cursor-not-allowed
              ${
                isDark
                  ? "border-[#8C7130]/45 hover:border-[#D4AF37] bg-[#101010]/90 text-[#F2D88A]"
                  : "border-[#8C7130]/55 hover:border-[#9E7B1E] bg-[#14110E] text-[#F2D88A]"
              }
            `}
          >
            <SlidersHorizontal
              className="
                w-3.5 h-3.5
                text-[#D4AF37]
              "
            />

            <span>
              {authLoading
                ? "LOADING"
                : isAdmin
                  ? "GATE ADMIN"
                  : user
                    ? "MY PASS"
                    : "SIGN IN"}
            </span>
          </button>

          {/* Only authenticated users can sign out. */}
          {user && (
            <button
              type="button"
              disabled={authLoading}
              onClick={onLogout}
              className="
                h-9 px-3 border
                border-[#8C7130]/45
                text-[#D4AF37]
                font-mono text-[11px]
                hover:border-[#D4AF37]
                disabled:opacity-50
                transition
              "
            >
              SIGN OUT
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

export default Header;