/**
 * GatePass 2FA — Cinematic concert footer.
 *
 * Displays the final concert photograph,
 * closing message and hackathon branding.
 */

import React from "react";

import ConcertPhoto
  from "../common/ConcertPhoto.jsx";

/**
 * Render the concert finale and footer.
 */
export function Footer() {
  return (
    <footer
      className="
        relative z-10 mt-16
        border-t border-[#8C7130]/35
        overflow-hidden
        bg-[#050505]
      "
    >
      {/* Final cinematic photograph */}
      <div
        className="
          relative
          h-[400px] sm:h-[480px]
          flex items-center justify-center
          overflow-hidden
          bg-[#050505]
        "
      >
        <ConcertPhoto
          assetKey="abelXoFinale"
          objectPosition="50% 44%"
          className="
            absolute inset-0
            w-full h-full
            object-cover opacity-85
          "
        />

        {/* Dark overlay improves text readability. */}
        <div
          className="
            absolute inset-0
            bg-gradient-to-b
            from-[#050505]/65
            via-[#050505]/30
            to-[#050505]
          "
        />

        {/* Closing concert message */}
        <div
          className="
            relative z-10
            text-center px-4
          "
        >
          <span
            className="
              font-mono text-[11px]
              tracking-[0.35em]
              uppercase
              text-[#D4AF37]
            "
          >
            ONE PASS · ONE ENTRY · ONE NIGHT
          </span>

          <h2
            style={{
              fontFamily:
                "'Cormorant Garamond', Georgia, serif",
            }}
            className="
              text-4xl sm:text-6xl
              font-semibold
              text-[#F5F1E8]
              mt-3
            "
          >
            See You Inside the Dark.
          </h2>
        </div>
      </div>

      {/* Metallic gold horizon divider */}
      <div
        className="
          h-[1px] w-full
          bg-gradient-to-r
          from-transparent
          via-[#D4AF37]
          to-transparent
          opacity-70
        "
      />

      {/* Minimal footer information */}
      <div
        className="
          max-w-6xl mx-auto
          px-4 sm:px-8 py-10
          flex flex-col sm:flex-row
          items-center justify-between
          gap-4
          text-xs text-[#F5F1E8]/55
        "
      >
        <div
          className="
            flex flex-wrap
            items-center justify-center
            gap-3
          "
        >
          <span
            style={{
              fontFamily:
                "'Space Grotesk', sans-serif",
            }}
            className="
              font-semibold
              tracking-[0.25em]
              text-[#F5F1E8]
              uppercase
            "
          >
            THE WEEKND
          </span>

          <span className="text-[#8C7130]">
            |
          </span>

          <span className="font-mono text-[11px]">
            GATEPASS 2FA · AWS HACKATHON @ KIIT
          </span>
        </div>

        <div
          className="
            font-mono text-[11px]
            text-[#8C7130]
            text-center sm:text-right
          "
        >
          DEMO EVENT · GATE SUPPORT · © 2026 XO GATEPASS
        </div>
      </div>
    </footer>
  );
}

export default Footer;