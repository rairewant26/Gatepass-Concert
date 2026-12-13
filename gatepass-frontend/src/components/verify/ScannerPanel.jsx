/**
 * GatePass 2FA — Gate credential scanner.
 *
 * Supports real camera-based QR scanning,
 * manual Pass ID verification and gate selection.
 *
 * All credential validation occurs on AWS.
 */

import React, { useEffect } from "react";

import {
  ScanLine,
  Camera,
  CameraOff,
  ShieldCheck,
  AlertTriangle,
  LoaderCircle,
  RefreshCw,
  MapPin,
} from "lucide-react";

import useCamera from "../../hooks/useCamera.js";

import MagneticButton
  from "../common/MagneticButton.jsx";

import {
  GATES,
} from "../../data/uiContent.js";

/**
 * Render the first stage of gate verification.
 */
export function ScannerPanel({
  isDark,
  gatePass,
}) {
  const {
    isAdmin,
    gateId,
    changeGate,
    passInput,
    setPassInput,
    busy,
    verification,
    handleVerifyStepOne,
    handleQRDetected,
    resetVerification,
  } = gatePass;

  // Prevent new scans while a PIN challenge is active.
  const awaitingPin = [
    "VALID_AWAITING_PIN",
    "INVALID_PIN",
  ].includes(verification.phase);

  const scannerEnabled =
    isAdmin && !busy && !awaitingPin;

  // Initialize the real QR scanner.
  const {
    cameraOpen,
    cameraError,
    videoRef,
    toggleCamera,
    stopCamera,
  } = useCamera(
    handleQRDetected,
    scannerEnabled
  );

  /**
   * Close the camera when the selected gate changes.
   */
  useEffect(() => {
    stopCamera();
  }, [gateId, stopCamera]);

  /**
   * Submit a manually entered Pass ID.
   */
  function handleManualSubmit(event) {
    event.preventDefault();

    if (
      !scannerEnabled ||
      !passInput.trim()
    ) {
      return;
    }

    stopCamera();

    void handleVerifyStepOne();
  }

  /**
   * Clear the local verification interface.
   */
  function handleReset() {
    stopCamera();

    resetVerification();
  }

  // Theme-dependent panel styles.
  const panelClass = isDark
    ? "bg-[#101010]/90 text-[#F5F1E8]"
    : "bg-[#F3ECE0]/95 text-[#14110E]";

  const inputClass = isDark
    ? "bg-[#050505] text-[#F5F1E8]"
    : "bg-[#FAF6EE] text-[#14110E]";

  const mutedClass = isDark
    ? "text-[#F5F1E8]/60"
    : "text-[#14110E]/65";

  return (
    <div
      className={`
        lg:col-span-6
        relative overflow-hidden
        border border-[#8C7130]/45
        backdrop-blur-md
        p-6 sm:p-8
        ${panelClass}
      `}
    >

      {/* Metallic top border */}
      <div
        className="
          absolute top-0 left-0 right-0
          h-[2px]
          bg-gradient-to-r
          from-transparent
          via-[#D4AF37]
          to-transparent
        "
      />

      {/* Scanner heading */}
      <div
        className="
          flex items-center
          justify-between gap-4
          mb-6
        "
      >
        <div className="flex items-center gap-3">
          <ScanLine
            className="
              w-6 h-6
              text-[#D4AF37]
            "
          />

          <div>
            <span
              className="
                block font-mono
                text-[10px]
                tracking-[0.25em]
                text-[#8C7130]
              "
            >
              STEP 01
            </span>

            <h3
              className="
                text-lg font-semibold
                tracking-wide
              "
            >
              Credential Scanner
            </h3>
          </div>
        </div>

        <span
          className="
            flex items-center gap-2
            font-mono text-[10px]
            tracking-widest
            text-[#D4AF37]
          "
        >
          <span
            className="
              w-2 h-2 rounded-full
              bg-[#D4AF37]
              animate-pulse
            "
          />

          {busy ? "PROCESSING" : "ONLINE"}
        </span>
      </div>

      {/* Gate selection */}
      <div className="mb-5">
        <label
          htmlFor="gate-selector"
          className="
            flex items-center gap-2
            font-mono text-[10px]
            tracking-widest
            text-[#8C7130]
            mb-2
          "
        >
          <MapPin size={13} />

          ACTIVE ENTRY GATE
        </label>

        <select
          id="gate-selector"
          value={gateId}
          disabled={busy || awaitingPin}
          onChange={(event) =>
            changeGate(event.target.value)
          }
          className={`
            w-full px-4 py-3
            border border-[#8C7130]/45
            font-mono text-sm
            outline-none
            focus:border-[#D4AF37]
            disabled:opacity-50
            ${inputClass}
          `}
        >
          {GATES.map((gate) => (
            <option key={gate} value={gate}>
              {gate}
            </option>
          ))}
        </select>
      </div>

      {/* Camera scanner viewport */}
      <div
        className="
          relative
          aspect-[4/3]
          overflow-hidden
          border border-[#8C7130]/45
          bg-[#050505]
          flex items-center justify-center
        "
      >

        {cameraOpen ? (
          /* Real device camera stream */
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="
              absolute inset-0
              w-full h-full
              object-cover
            "
          />
        ) : (
          /* Scanner standby screen */
          <div
            className="
              flex flex-col
              items-center
              justify-center
              text-center px-6
            "
          >
            {busy ? (
              <LoaderCircle
                className="
                  w-14 h-14
                  text-[#D4AF37]
                  animate-spin
                "
              />
            ) : awaitingPin ? (
              <ShieldCheck
                className="
                  w-14 h-14
                  text-[#D4AF37]
                "
              />
            ) : (
              <ScanLine
                className="
                  w-14 h-14
                  text-[#D4AF37]/70
                "
              />
            )}

            <span
              className="
                mt-4 font-mono
                text-xs tracking-widest
                text-[#D4AF37]
              "
            >
              {busy
                ? "VERIFYING CREDENTIAL"
                : awaitingPin
                  ? "CREDENTIAL VALIDATED"
                  : "SCANNER STANDBY"}
            </span>

            <p
              className="
                mt-2 text-xs
                text-[#F5F1E8]/45
              "
            >
              {awaitingPin
                ? "Continue to PIN authorization."
                : "Activate camera or enter a Pass ID."}
            </p>
          </div>
        )}

        {/* Decorative scanner targeting frame */}
        <div
          aria-hidden="true"
          className="
            absolute inset-[18%]
            pointer-events-none
          "
        >
          <span
            className="
              absolute top-0 left-0
              w-7 h-7
              border-t-2 border-l-2
              border-[#D4AF37]
            "
          />

          <span
            className="
              absolute top-0 right-0
              w-7 h-7
              border-t-2 border-r-2
              border-[#D4AF37]
            "
          />

          <span
            className="
              absolute bottom-0 left-0
              w-7 h-7
              border-b-2 border-l-2
              border-[#D4AF37]
            "
          />

          <span
            className="
              absolute bottom-0 right-0
              w-7 h-7
              border-b-2 border-r-2
              border-[#D4AF37]
            "
          />

          {/* Animated scanner line */}
          {cameraOpen && (
            <div
              className="
                absolute left-0 right-0
                h-[2px]
                bg-[#D4AF37]
                shadow-[0_0_15px_#D4AF37]
                motion-reduce:hidden
              "
              style={{
                animation:
                  "scanLine 2.5s linear infinite",
              }}
            />
          )}
        </div>

        {/* Gate identifier overlay */}
        <span
          className="
            absolute bottom-3 left-3
            px-2 py-1
            bg-black/70
            font-mono text-[10px]
            tracking-widest
            text-[#D4AF37]
          "
        >
          {gateId} // QR TERMINAL
        </span>
      </div>

      {/* Camera activation button */}
      <MagneticButton
        disabled={!scannerEnabled && !cameraOpen}
        onClick={toggleCamera}
        className="
          mt-4 w-full py-3
          border border-[#D4AF37]/65
          text-[#D4AF37]
          font-mono text-xs
          tracking-widest
          flex items-center justify-center gap-2
          hover:bg-[#D4AF37]/10
        "
      >
        {cameraOpen ? (
          <CameraOff size={17} />
        ) : (
          <Camera size={17} />
        )}

        {cameraOpen
          ? "CLOSE CAMERA"
          : "ACTIVATE CAMERA"}
      </MagneticButton>

      {/* Camera permission or device errors */}
      {cameraError && (
        <div
          role="alert"
          className="
            mt-3 p-3
            border border-red-500/35
            bg-red-500/10
            flex items-start gap-2
            text-red-500 text-xs
          "
        >
          <AlertTriangle
            size={16}
            className="shrink-0"
          />

          <span>{cameraError}</span>
        </div>
      )}

      {/* Manual verification divider */}
      <div className="flex items-center gap-4 my-6">
        <div className="flex-1 h-px bg-[#8C7130]/30" />

        <span
          className="
            font-mono text-[10px]
            tracking-widest
            text-[#8C7130]
          "
        >
          OR MANUAL ENTRY
        </span>

        <div className="flex-1 h-px bg-[#8C7130]/30" />
      </div>

      {/* Manual Pass ID form */}
      <form onSubmit={handleManualSubmit}>
        <label
          htmlFor="manual-pass-id"
          className="
            block font-mono text-[10px]
            tracking-widest
            text-[#8C7130]
            mb-2
          "
        >
          ATTENDEE PASS ID
        </label>

        <input
          id="manual-pass-id"
          type="text"
          value={passInput}
          disabled={!scannerEnabled}
          onChange={(event) =>
            setPassInput(
              event.target.value.toUpperCase()
            )
          }
          placeholder="KIIT-AWS-101"
          autoComplete="off"
          spellCheck={false}
          maxLength={80}
          className={`
            w-full px-4 py-4
            border border-[#8C7130]/45
            font-mono text-sm
            tracking-wider
            outline-none
            focus:border-[#D4AF37]
            placeholder:text-[#8C7130]/60
            disabled:opacity-50
            ${inputClass}
          `}
        />

        <MagneticButton
          type="submit"
          disabled={
            !scannerEnabled ||
            !passInput.trim()
          }
          className="
            mt-3 w-full py-4
            bg-[#D4AF37]
            hover:bg-[#F2D88A]
            text-[#050505]
            font-mono text-xs
            font-bold tracking-widest
            flex items-center justify-center gap-2
          "
        >
          {busy ? (
            <LoaderCircle
              size={16}
              className="animate-spin"
            />
          ) : (
            <ScanLine size={16} />
          )}

          {busy
            ? "VERIFYING..."
            : "SCAN ID"}
        </MagneticButton>
      </form>

      {/* Reset the local scanner interface */}
      <button
        type="button"
        onClick={handleReset}
        disabled={busy}
        className="
          mt-4 w-full py-2
          flex items-center justify-center gap-2
          text-[#8C7130]
          hover:text-[#D4AF37]
          font-mono text-[10px]
          tracking-widest
          disabled:opacity-50
          transition
        "
      >
        <RefreshCw size={13} />

        RESET TERMINAL
      </button>

      {/* Security information */}
      <p
        className={`
          mt-5 text-[11px]
          leading-relaxed
          ${mutedClass}
        `}
      >
        QR signatures and credential status are
        validated by the AWS backend. Resetting
        this terminal does not reset a redeemed
        pass or cancel an active backend challenge.
      </p>
    </div>
  );
}

export default ScannerPanel;