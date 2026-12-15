/**
 * GatePass 2FA — Interactive hanging credential.
 *
 * Features:
 * - Direction-correct pendulum motion
 * - Elastic lanyard
 * - Metallic buckle
 * - Double-sided 3D credential
 * - Click-to-flip interaction
 */

import React from "react";

import usePendulum from "../../hooks/usePendulum.js";

import PassCardFront from "./PassCardFront.jsx";
import PassCardBack from "./PassCardBack.jsx";

export function HangingPass({
  pass,
  seconds,
  isTouchDevice = false,
}) {
  const {
    cardRef,
    pivotRef,
    cardTilt,
    cardFlipped,
    pendulumState,
    currentSlingLength,
    handleSlingPointerDown,
    handleCardPointerMove,
    handleCardPointerLeave,
    handleCardClick,
    handleCardKeyDown,
  } = usePendulum(isTouchDevice);

  return (
    <div className="lg:col-span-7 flex flex-col items-center">

      {/* Complete hanging credential */}
      <div
        ref={pivotRef}
        className="
          relative w-full
          max-w-[440px]
          min-h-[750px]
          flex flex-col items-center
          pt-2
        "
      >

        {/* GOLD ANCHOR MOUNT */}
        <div
          aria-hidden="true"
          className="
            relative z-30
            flex flex-col items-center
            pointer-events-none
          "
        >
          <div
            className="
              w-24 h-2.5 rounded-full
              bg-gradient-to-r
              from-[#8C7130]
              via-[#F2D88A]
              to-[#8C7130]
              shadow-[0_0_18px_rgba(212,175,55,0.55)]
            "
          />

          <div
            className="
              w-8 h-3.5 -mt-0.5
              rounded-b-md
              border-2 border-[#D4AF37]
              bg-[#050505]
            "
          />
        </div>

        {/* FREE-SWINGING PENDULUM */}
        <div
          style={{
            transform: `rotate(${pendulumState.angle}deg)`,
            transformOrigin: "50% 0px",
          }}
          className="
            relative -mt-1
            flex flex-col items-center
            will-change-transform
          "
        >

          {/* BLACK AND GOLD LANYARD */}
          <div
            onPointerDown={handleSlingPointerDown}
            style={{
              height: `${currentSlingLength}px`,
              touchAction: "none",
            }}
            className="
              relative overflow-hidden
              w-12 bg-[#070707]
              border-x-[3px]
              border-[#D4AF37]
              shadow-[0_14px_32px_rgba(0,0,0,0.9)]
              flex flex-col items-center
              justify-between py-4
              cursor-grab
              active:cursor-grabbing
              select-none
            "
          >

            {/* Central gold pinstripe */}
            <div
              aria-hidden="true"
              className="
                absolute inset-y-0
                left-1/2 -translate-x-1/2
                w-[1px]
                bg-[#D4AF37]/30
                pointer-events-none
              "
            />

            <span
              className="
                relative z-10
                font-mono text-[9px]
                font-bold tracking-[0.3em]
                text-[#F2D88A]
                bg-[#070707]
                py-1 rotate-90
                pointer-events-none
              "
            >
              XO
            </span>

            <span
              className="
                relative z-10
                font-mono text-[8px]
                font-semibold tracking-[0.28em]
                text-[#D4AF37]
                bg-[#070707]
                py-1 rotate-90
                pointer-events-none
              "
            >
              WEEKND
            </span>

            <span
              className="
                relative z-10
                font-mono text-[9px]
                font-bold tracking-[0.3em]
                text-[#F2D88A]
                bg-[#070707]
                py-1 rotate-90
                pointer-events-none
              "
            >
              {pass.tier}
            </span>
          </div>

          {/* METALLIC BUCKLE AND CLASP */}
          <div
            aria-hidden="true"
            className="
              flex flex-col items-center
              -mt-0.5 z-20
              pointer-events-none
            "
          >
            <div
              className="
                w-14 h-3 rounded-[2px]
                bg-gradient-to-r
                from-[#8C7130]
                via-[#F2D88A]
                to-[#8C7130]
                border border-[#050505]
                shadow-md
              "
            />

            <div
              className="
                w-6 h-7 -mt-0.5
                rounded-b-md
                border-[2.5px]
                border-[#F2D88A]
                bg-[#0A0A0A]
                flex items-center justify-center
                shadow-lg
              "
            >
              <div
                className="
                  w-2 h-3 rounded-full
                  bg-[#D4AF37]
                "
              />
            </div>
          </div>

          {/* INTERACTIVE DIGITAL ID */}
          <div
            ref={cardRef}
            onPointerDown={handleSlingPointerDown}
            onPointerMove={handleCardPointerMove}
            onPointerLeave={handleCardPointerLeave}
            onClick={handleCardClick}
            onKeyDown={handleCardKeyDown}
            onDragStart={(event) => event.preventDefault()}
            role="button"
            tabIndex={0}
            aria-pressed={cardFlipped}
            aria-label={
              cardFlipped
                ? "Digital pass back. Click to show QR credential."
                : "Digital pass front. Click to reveal PIN."
            }
            className="
              relative z-10
              w-[min(330px,calc(100vw-48px))]
              sm:w-[350px]
              h-[510px] -mt-1
              cursor-grab
              active:cursor-grabbing
              select-none
              outline-none
              focus-visible:ring-2
              focus-visible:ring-[#D4AF37]
            "
            style={{
              perspective: "1200px",
              WebkitPerspective: "1200px",
              touchAction: "none",
              transformOrigin: "top center",
            }}
          >

            {/* HOVER TILT LAYER */}
            <div
              className="
                relative w-full h-full
                transition-transform
                duration-150 ease-out
                motion-reduce:transition-none
              "
              style={{
                transform: `
                  rotateX(${cardTilt.rotateX}deg)
                  rotateY(${cardTilt.rotateY}deg)
                `,
                transformStyle: "preserve-3d",
                WebkitTransformStyle: "preserve-3d",
              }}
            >

              {/* INDEPENDENT 180-DEGREE FLIP LAYER */}
              <div
                className="
                  relative w-full h-full
                  transition-transform
                  duration-700
                  motion-reduce:transition-none
                "
                style={{
                  transform: `
                    rotateY(${cardFlipped ? 180 : 0}deg)
                  `,
                  transformStyle: "preserve-3d",
                  WebkitTransformStyle: "preserve-3d",
                  transitionTimingFunction:
                    "cubic-bezier(0.22, 1, 0.36, 1)",
                }}
              >

                {/* FRONT FACE */}
                <div
                  className="absolute inset-0"
                  style={{
                    transformStyle: "preserve-3d",
                    pointerEvents: cardFlipped
                      ? "none"
                      : "auto",
                  }}
                >
                  <PassCardFront
                    pass={pass}
                    cardTilt={cardTilt}
                    flipped={cardFlipped}
                  />
                </div>

                {/* BACK FACE */}
                <div
                  className="absolute inset-0"
                  style={{
                    transformStyle: "preserve-3d",
                    pointerEvents: cardFlipped
                      ? "auto"
                      : "none",
                  }}
                >
                  <PassCardBack
                    pass={pass}
                    seconds={seconds}
                    flipped={cardFlipped}
                  />
                </div>

              </div>
            </div>
          </div>
        </div>
      </div>

      {/* INTERACTION INSTRUCTIONS */}
      <span
        className="
          mt-4 font-mono text-[10px]
          tracking-widest
          text-[#8C7130]
          text-center
        "
      >
        DRAG TO SWAY · PULL TO BOUNCE · CLICK TO FLIP
      </span>
    </div>
  );
}

export default HangingPass;