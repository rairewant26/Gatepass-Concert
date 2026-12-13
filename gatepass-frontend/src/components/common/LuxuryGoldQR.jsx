/**
 * Genuine QR credential with a luxury gold frame.
 *
 * Renders the exact signed payload returned by AWS.
 * Never generates signatures or attendee credentials.
 */

import React from "react";

import {
  QRCodeSVG,
} from "qrcode.react";

import {
  Lock,
  ShieldCheck,
} from "lucide-react";

export function LuxuryGoldQR({
  value,
  size = 128,
  locked = false,
}) {
  const hasCredential =
    typeof value === "string" &&
    value.trim().length > 0;

  return (
    <div
      className="
        relative inline-flex
        flex-col items-center
        justify-center
        max-w-full
        p-[2px]
        bg-gradient-to-br
        from-[#F2D88A]
        via-[#8C7130]
        to-[#D4AF37]
        shadow-[0_0_25px_rgba(212,175,55,0.18)]
      "
    >
      <div
        className="
          relative
          bg-[#F5F1E8]
          p-2
          max-w-full
        "
      >
        {locked ? (
          /* Redeemed credentials cannot be scanned again. */
          <div
            style={{
              width: size,
              height: size,
            }}
            className="
              flex flex-col
              items-center
              justify-center
              gap-3
              bg-[#101010]
              text-[#D4AF37]
            "
          >
            <Lock size={32} />

            <span
              className="
                font-mono text-[10px]
                tracking-widest
                text-center
              "
            >
              LOCKED · 1/1
            </span>

            <span
              className="
                text-[9px]
                text-[#F5F1E8]/60
              "
            >
              PASS REDEEMED
            </span>
          </div>
        ) : hasCredential ? (
          /* Encode the backend's signed QR payload. */
          <QRCodeSVG
            value={value}
            size={size}
            level="M"
            marginSize={4}
            bgColor="#F5F1E8"
            fgColor="#050505"
            title="Signed GatePass entry credential"
            style={{
              display: "block",
              maxWidth: "100%",
              height: "auto",
            }}
          />
        ) : (
          /* Never substitute a fake QR credential. */
          <div
            style={{
              width: size,
              height: size,
            }}
            className="
              flex flex-col
              items-center
              justify-center
              gap-3
              bg-[#101010]
              text-[#D4AF37]
            "
          >
            <ShieldCheck size={30} />

            <span
              className="
                font-mono text-[10px]
                uppercase text-center
              "
            >
              QR Unavailable
            </span>
          </div>
        )}

        {/* Decorative gold corners outside the QR area. */}
        <span
          aria-hidden="true"
          className="
            pointer-events-none
            absolute top-0 left-0
            w-3 h-3
            border-t-2 border-l-2
            border-[#D4AF37]
          "
        />

        <span
          aria-hidden="true"
          className="
            pointer-events-none
            absolute top-0 right-0
            w-3 h-3
            border-t-2 border-r-2
            border-[#D4AF37]
          "
        />

        <span
          aria-hidden="true"
          className="
            pointer-events-none
            absolute bottom-0 left-0
            w-3 h-3
            border-b-2 border-l-2
            border-[#D4AF37]
          "
        />

        <span
          aria-hidden="true"
          className="
            pointer-events-none
            absolute bottom-0 right-0
            w-3 h-3
            border-b-2 border-r-2
            border-[#D4AF37]
          "
        />
      </div>
    </div>
  );
}

export default LuxuryGoldQR;