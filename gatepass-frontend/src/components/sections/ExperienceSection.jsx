/**
 * GatePass 2FA — Three-act cinematic concert gallery.
 *
 * Displays three editorial concert photographs
 * with staggered positioning and hover animations.
 */

import React from "react";

import ConcertPhoto
  from "../common/ConcertPhoto.jsx";

import CinematicReveal
  from "../common/CinematicReveal.jsx";

// Configuration for the three concert acts.
const CONCERT_ACTS = [
  {
    id: "act-one",

    label: "ACT I · THE SIGN",

    title: "XO Till We Overdose",

    assetKey: "xoHandSign",

    objectPosition: "52% 22%",

    offset: "",

    accent: "text-[#D4AF37]",
  },

  {
    id: "act-two",

    label: "ACT II · DAWN FM",

    title: "Purgatory in Chrome & Gold",

    assetKey: "chromeMaskTrench",

    objectPosition: "48% 20%",

    offset: "md:mt-10",

    accent: "text-[#F2D88A]",
  },

  {
    id: "act-three",

    label: "ACT III · HURRY UP TOMORROW",

    title: "Beyond the Horizon",

    assetKey: "duskMonumentTriumph",

    objectPosition: "42% 38%",

    offset: "md:mt-20",

    accent: "text-[#D4AF37]",
  },
];

/**
 * Render an individual concert gallery card.
 */
function ExperienceCard({ act }) {
  return (
    <div
      className={`
        group
        ${act.offset}
      `}
    >
      <div
        className="
          relative aspect-[3/4]
          overflow-hidden
          border border-[#8C7130]/45
          bg-[#101010]
        "
      >
        {/* Concert photograph */}
        <ConcertPhoto
          assetKey={act.assetKey}
          objectPosition={act.objectPosition}
          className="
            w-full h-full object-cover
            transition-transform
            duration-1000 ease-out
            group-hover:scale-105
          "
        />

        {/* Dark overlay for readable text */}
        <div
          className="
            absolute inset-0
            bg-gradient-to-t
            from-[#050505]
            via-transparent
            to-transparent
            opacity-80
            pointer-events-none
          "
        />

        {/* Concert act information */}
        <div className="absolute bottom-5 left-5 right-5">
          <span
            className={`
              font-mono text-[10px]
              tracking-[0.28em]
              uppercase
              ${act.accent}
            `}
          >
            {act.label}
          </span>

          <h3
            style={{
              fontFamily:
                "'Cormorant Garamond', Georgia, serif",
            }}
            className="
              text-2xl
              text-[#F5F1E8]
              mt-1
            "
          >
            {act.title}
          </h3>
        </div>
      </div>
    </div>
  );
}

/**
 * Render the complete three-act concert gallery.
 */
export function ExperienceSection({
  isDark,
}) {
  return (
    <section
      id="the-experience"
      className="
        relative z-10
        scroll-mt-28 md:scroll-mt-20
        py-24 sm:py-32
        px-4 sm:px-8
        max-w-6xl mx-auto
        border-t border-[#8C7130]/25
      "
    >
      <CinematicReveal>

        {/* Section heading */}
        <div className="mb-16">
          <span
            className="
              font-mono text-xs
              tracking-[0.3em]
              uppercase text-[#D4AF37]
            "
          >
            04 // THE ATMOSPHERE
          </span>

          <h2
            style={{
              fontFamily:
                "'Cormorant Garamond', Georgia, serif",
            }}
            className={`
              text-4xl sm:text-6xl
              font-semibold mt-2
              ${
                isDark
                  ? "text-[#F5F1E8]"
                  : "text-[#14110E]"
              }
            `}
          >
            Three Acts of Midnight
          </h2>
        </div>

        {/* Responsive three-act gallery */}
        <div
          className="
            grid grid-cols-1 md:grid-cols-3
            gap-6 lg:gap-8
            items-start
          "
        >
          {CONCERT_ACTS.map((act) => (
            <ExperienceCard
              key={act.id}
              act={act}
            />
          ))}
        </div>
      </CinematicReveal>
    </section>
  );
}

export default ExperienceSection;