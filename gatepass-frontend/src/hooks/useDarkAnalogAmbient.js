/**
 * Generates cinematic ambient audio
 * using the browser Web Audio API.
 *
 * No external audio file is required.
 */

import {
  useState,
  useRef,
  useEffect,
  useCallback,
} from "react";

export function useDarkAnalogAmbient() {
  const [isPlaying, setIsPlaying] =
    useState(false);

  const audioRef = useRef(null);

  const pendingRef = useRef(false);

  /**
   * Stop oscillators and release audio resources.
   */
  const stopAudio = useCallback(async () => {
    const audio = audioRef.current;

    audioRef.current = null;

    if (!audio) {
      setIsPlaying(false);

      return;
    }

    audio.oscillators.forEach(
      (oscillator) => {
        try {
          oscillator.stop();

          oscillator.disconnect();
        } catch {
          // Oscillator may already be stopped.
        }
      }
    );

    try {
      audio.filter.disconnect();

      audio.master.disconnect();

      if (
        audio.context.state !== "closed"
      ) {
        await audio.context.close();
      }
    } catch {
      // Audio resources may already be released.
    }

    setIsPlaying(false);
  }, []);

  /**
   * Create a quiet, low-frequency ambient sound.
   */
  const startAudio = useCallback(async () => {
    if (
      audioRef.current ||
      pendingRef.current
    ) {
      return;
    }

    const AudioContext =
      window.AudioContext ||
      window.webkitAudioContext;

    if (!AudioContext) {
      console.warn(
        "Web Audio is not supported."
      );

      return;
    }

    pendingRef.current = true;

    let context;

    try {
      context = new AudioContext();

      const master = context.createGain();

      master.gain.value = 0;

      const filter =
        context.createBiquadFilter();

      filter.type = "lowpass";

      filter.frequency.value = 210;

      filter.Q.value = 2.4;

      filter.connect(master);

      master.connect(
        context.destination
      );

      const frequencies = [
        36.71,
        55,
        87.31,
      ];

      const oscillators =
        frequencies.map(
          (frequency, index) => {
            const oscillator =
              context.createOscillator();

            const gain =
              context.createGain();

            oscillator.type =
              index === 0
                ? "sine"
                : "triangle";

            oscillator.frequency.value =
              frequency;

            gain.gain.value =
              index === 0
                ? 0.6
                : 0.2;

            oscillator.connect(gain);

            gain.connect(filter);

            oscillator.start();

            return oscillator;
          }
        );

      audioRef.current = {
        context,
        master,
        filter,
        oscillators,
      };

      await context.resume();

      // Fade in instead of starting abruptly.
      master.gain.linearRampToValueAtTime(
        0.055,
        context.currentTime + 1.5
      );

      setIsPlaying(true);
    } catch (error) {
      console.error(
        "Ambient audio failed:",
        error.message
      );

      if (audioRef.current) {
        await stopAudio();
      } else if (
        context &&
        context.state !== "closed"
      ) {
        await context.close();
      }

      setIsPlaying(false);
    } finally {
      pendingRef.current = false;
    }
  }, [stopAudio]);

  /**
   * Toggle ambient audio on or off.
   */
  const toggleAudio = useCallback(async () => {
    if (pendingRef.current) return;

    if (audioRef.current) {
      await stopAudio();
    } else {
      await startAudio();
    }
  }, [
    startAudio,
    stopAudio,
  ]);

  /**
   * Release audio resources when unmounted.
   */
  useEffect(() => {
    return () => {
      const audio = audioRef.current;

      audioRef.current = null;

      if (!audio) return;

      audio.oscillators.forEach(
        (oscillator) => {
          try {
            oscillator.stop();
          } catch {
            // Already stopped.
          }
        }
      );

      if (
        audio.context.state !== "closed"
      ) {
        audio.context.close().catch(
          () => {}
        );
      }
    };
  }, []);

  return {
    isPlaying,
    toggleAudio,
    stopAudio,
  };
}

export default useDarkAnalogAmbient;