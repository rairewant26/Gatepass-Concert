/**
 * Camera-based QR scanner using ZXing.
 *
 * Opens the device camera, decodes QR credentials
 * and stops scanning after a successful detection.
 */

import {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";

import {
  BrowserQRCodeReader,
} from "@zxing/browser";

export function useCamera(
  onDetected,
  enabled = true
) {
  const [cameraOpen, setCameraOpen] =
    useState(false);

  const [cameraError, setCameraError] =
    useState("");

  const videoRef = useRef(null);

  const controlsRef = useRef(null);

  const callbackRef = useRef(onDetected);

  const detectedRef = useRef(false);

  // Keep the latest detection callback.
  useEffect(() => {
    callbackRef.current = onDetected;
  }, [onDetected]);

  /**
   * Release all camera resources.
   */
  const releaseCamera = useCallback(() => {
    try {
      controlsRef.current?.stop();
    } catch {
      // The scanner may already be stopped.
    }

    controlsRef.current = null;

    const video = videoRef.current;

    if (video?.srcObject) {
      video.srcObject
        .getTracks()
        .forEach((track) => track.stop());

      video.srcObject = null;
    }
  }, []);

  /**
   * Stop scanning and close the camera.
   */
  const stopCamera = useCallback(() => {
    releaseCamera();

    setCameraOpen(false);
  }, [releaseCamera]);

  /**
   * Open or close the camera scanner.
   */
  const toggleCamera = useCallback(() => {
    if (!enabled) return;

    if (cameraOpen) {
      stopCamera();

      return;
    }

    setCameraError("");

    if (
      !navigator.mediaDevices?.getUserMedia
    ) {
      setCameraError(
        "Camera access requires HTTPS or localhost."
      );

      return;
    }

    detectedRef.current = false;

    setCameraOpen(true);
  }, [
    enabled,
    cameraOpen,
    stopCamera,
  ]);

  // Disable the camera when administrator access is lost.
  useEffect(() => {
    if (!enabled) {
      stopCamera();
    }
  }, [enabled, stopCamera]);

  /**
   * Initialize the QR scanner when the video
   * element becomes available.
   */
  useEffect(() => {
    if (
      !cameraOpen ||
      !enabled ||
      !videoRef.current
    ) {
      return;
    }

    let active = true;

    const video = videoRef.current;

    const reader = new BrowserQRCodeReader();

    async function startScanner() {
      try {
        const controls =
          await reader.decodeFromConstraints(
            {
              audio: false,

              video: {
                facingMode: {
                  ideal: "environment",
                },

                width: {
                  ideal: 1280,
                },

                height: {
                  ideal: 720,
                },
              },
            },

            video,

            (result, error, scannerControls) => {
              if (
                !active ||
                detectedRef.current ||
                !result
              ) {
                return;
              }

              detectedRef.current = true;

              const payload = result.getText();

              scannerControls?.stop();

              stopCamera();

              // Send the complete QR payload.
              callbackRef.current?.(payload);
            }
          );

        if (
          !active ||
          detectedRef.current
        ) {
          controls.stop();

          return;
        }

        controlsRef.current = controls;
      } catch (error) {
        if (!active) return;

        const messages = {
          NotAllowedError:
            "Camera permission was denied.",

          NotFoundError:
            "No available camera was found.",

          NotReadableError:
            "The camera may be in use by another application.",
        };

        setCameraError(
          messages[error.name] ||
          error.message ||
          "Unable to start the camera."
        );

        stopCamera();
      }
    }

    startScanner();

    return () => {
      active = false;

      releaseCamera();

      video.srcObject
        ?.getTracks()
        .forEach((track) => track.stop());

      video.srcObject = null;
    };
  }, [
    cameraOpen,
    enabled,
    stopCamera,
    releaseCamera,
  ]);

  return {
    cameraOpen,
    cameraError,
    videoRef,
    toggleCamera,
    stopCamera,
  };
}

export default useCamera;