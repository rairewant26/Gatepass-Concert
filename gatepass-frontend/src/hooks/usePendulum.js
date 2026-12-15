/**
 * Interactive hanging credential physics.
 *
 * Supports:
 * - Direction-correct dragging
 * - Elastic lanyard stretching
 * - Damped pendulum motion
 * - Pointer-responsive 3D tilt
 * - Cursor-responsive metallic glare
 * - Click and keyboard flipping
 */

import {
  useState,
  useRef,
  useEffect,
  useCallback,
} from "react";

const MAX_ANGLE = 42;
const MIN_STRETCH = -24;
const MAX_STRETCH = 115;
const BASE_LENGTH = 195;
const DRAG_THRESHOLD = 6;

const DEFAULT_TILT = {
  rotateX: 0,
  rotateY: 0,
  glareX: 50,
  glareY: 50,
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function usePendulum(isTouchDevice = false) {
  const cardRef = useRef(null);
  const pivotRef = useRef(null);
  const animationRef = useRef(null);
  const suppressClickRef = useRef(false);
  const dragRef = useRef(null);

  const physicsRef = useRef({
    angle: 0,
    velocity: 0,
    stretch: 0,
    stretchVelocity: 0,
  });

  const [cardFlipped, setCardFlipped] =
    useState(false);

  const [cardTilt, setCardTilt] =
    useState(DEFAULT_TILT);

  const [pendulumState, setPendulumState] =
    useState({
      angle: 0,
      stretch: 0,
    });

  // Publish physics values to React.
  const publishPhysics = useCallback(() => {
    const physics = physicsRef.current;

    setPendulumState({
      angle: physics.angle,
      stretch: physics.stretch,
    });
  }, []);

  // Stop the current animation loop.
  const stopAnimation = useCallback(() => {
    if (animationRef.current !== null) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
  }, []);

  // Simulate gravity, momentum and elastic recoil.
  const startAnimation = useCallback(() => {
    stopAnimation();

    let previousTime = null;

    function animate(timestamp) {
      const physics = physicsRef.current;

      const delta =
        previousTime === null
          ? 1
          : clamp(
              (timestamp - previousTime) / 16.67,
              0.25,
              2
            );

      previousTime = timestamp;

      // Gravity and angular damping.
      physics.velocity +=
        -physics.angle * 0.032 * delta;

      physics.velocity *= Math.pow(0.955, delta);

      physics.angle += physics.velocity * delta;

      // Elastic spring and stretch damping.
      physics.stretchVelocity +=
        -physics.stretch * 0.085 * delta;

      physics.stretchVelocity *=
        Math.pow(0.86, delta);

      physics.stretch +=
        physics.stretchVelocity * delta;

      physics.angle = clamp(
        physics.angle,
        -MAX_ANGLE,
        MAX_ANGLE
      );

      physics.stretch = clamp(
        physics.stretch,
        MIN_STRETCH,
        MAX_STRETCH
      );

      const settled =
        Math.abs(physics.angle) < 0.08 &&
        Math.abs(physics.velocity) < 0.08 &&
        Math.abs(physics.stretch) < 0.08 &&
        Math.abs(physics.stretchVelocity) < 0.08;

      if (settled) {
        physics.angle = 0;
        physics.velocity = 0;
        physics.stretch = 0;
        physics.stretchVelocity = 0;

        publishPhysics();

        animationRef.current = null;
        return;
      }

      publishPhysics();

      animationRef.current =
        requestAnimationFrame(animate);
    }

    animationRef.current =
      requestAnimationFrame(animate);
  }, [stopAnimation, publishPhysics]);

  // Begin a potential click or drag.
  const handleSlingPointerDown = useCallback(
    (event) => {
      if (event.button !== 0) return;

      if (event.isPrimary === false) return;

      if (dragRef.current) return;

      stopAnimation();

      suppressClickRef.current = false;

      const physics = physicsRef.current;

      physics.velocity = 0;
      physics.stretchVelocity = 0;

      setCardTilt(DEFAULT_TILT);

      dragRef.current = {
        pointerId: event.pointerId,

        target: event.currentTarget,

        startX: event.clientX,
        startY: event.clientY,

        startAngle: physics.angle,
        startStretch: physics.stretch,

        lastAngle: physics.angle,
        lastStretch: physics.stretch,

        lastTime: performance.now(),

        moved: false,
      };

      event.currentTarget.setPointerCapture?.(
        event.pointerId
      );
    },
    [stopAnimation]
  );

  // Handle movement, release and cancellation.
  useEffect(() => {
    function handleMove(event) {
      const drag = dragRef.current;

      if (
        !drag ||
        event.pointerId !== drag.pointerId
      ) {
        return;
      }

      const deltaX = event.clientX - drag.startX;
      const deltaY = event.clientY - drag.startY;

      const distance = Math.hypot(deltaX, deltaY);

      // Small movements remain ordinary clicks.
      if (!drag.moved && distance < DRAG_THRESHOLD) {
        return;
      }

      drag.moved = true;
      suppressClickRef.current = true;

      /*
       * IMPORTANT:
       * A downward-hanging element moves right
       * when its CSS rotation becomes negative.
       */
      const angle = clamp(
        drag.startAngle - deltaX * 0.18,
        -MAX_ANGLE,
        MAX_ANGLE
      );

      const stretch = clamp(
        drag.startStretch + deltaY * 0.65,
        MIN_STRETCH,
        MAX_STRETCH
      );

      const now = performance.now();

      const deltaTime = Math.max(
        8,
        now - drag.lastTime
      );

      const physics = physicsRef.current;

      // Preserve release momentum.
      physics.velocity = clamp(
        (angle - drag.lastAngle) *
          (16.67 / deltaTime),
        -10,
        10
      );

      physics.stretchVelocity = clamp(
        (stretch - drag.lastStretch) *
          (16.67 / deltaTime),
        -18,
        18
      );

      physics.angle = angle;
      physics.stretch = stretch;

      drag.lastAngle = angle;
      drag.lastStretch = stretch;
      drag.lastTime = now;

      publishPhysics();
    }

    function handleRelease(event) {
      const drag = dragRef.current;

      if (
        !drag ||
        event.pointerId !== drag.pointerId
      ) {
        return;
      }

      dragRef.current = null;

      const cancelled =
        event.type === "pointercancel";

      suppressClickRef.current =
        drag.moved || cancelled;

      const physics = physicsRef.current;

      // Prevent stale momentum after holding still.
      if (
        cancelled ||
        performance.now() - drag.lastTime > 100
      ) {
        physics.velocity = 0;
        physics.stretchVelocity = 0;
      }

      if (
        drag.target?.hasPointerCapture?.(
          event.pointerId
        )
      ) {
        drag.target.releasePointerCapture(
          event.pointerId
        );
      }

      setCardTilt(DEFAULT_TILT);

      // Resume swinging even after a simple click.
      startAnimation();
    }

    window.addEventListener(
      "pointermove",
      handleMove
    );

    window.addEventListener(
      "pointerup",
      handleRelease
    );

    window.addEventListener(
      "pointercancel",
      handleRelease
    );

    return () => {
      window.removeEventListener(
        "pointermove",
        handleMove
      );

      window.removeEventListener(
        "pointerup",
        handleRelease
      );

      window.removeEventListener(
        "pointercancel",
        handleRelease
      );

      stopAnimation();
    };
  }, [
    publishPhysics,
    startAnimation,
    stopAnimation,
  ]);

  // Apply subtle 3D tilt during mouse hover.
  const handleCardPointerMove = useCallback(
    (event) => {
      if (
        isTouchDevice ||
        event.pointerType === "touch" ||
        dragRef.current ||
        !cardRef.current
      ) {
        return;
      }

      const rect =
        cardRef.current.getBoundingClientRect();

      if (!rect.width || !rect.height) return;

      const x = clamp(
        (event.clientX - rect.left) / rect.width,
        0,
        1
      );

      const y = clamp(
        (event.clientY - rect.top) / rect.height,
        0,
        1
      );

      setCardTilt({
        rotateX: clamp((0.5 - y) * 18, -9, 9),

        rotateY: clamp((x - 0.5) * 18, -9, 9),

        glareX: x * 100,
        glareY: y * 100,
      });
    },
    [isTouchDevice]
  );

  // Restore neutral tilt.
  const handleCardPointerLeave = useCallback(() => {
    setCardTilt(DEFAULT_TILT);
  }, []);

  // Flip only when the interaction was not a drag.
  const handleCardClick = useCallback(() => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }

    setCardTilt(DEFAULT_TILT);

    setCardFlipped((previous) => !previous);
  }, []);

  // Keyboard accessibility.
  const handleCardKeyDown = useCallback((event) => {
    if (
      event.key === "Enter" ||
      event.key === " "
    ) {
      event.preventDefault();

      if (event.repeat) return;

      suppressClickRef.current = false;

      setCardTilt(DEFAULT_TILT);

      setCardFlipped((previous) => !previous);
    }
  }, []);

  const currentSlingLength = Math.max(
    145,
    BASE_LENGTH + pendulumState.stretch
  );

  return {
    cardRef,
    pivotRef,
    cardTilt,
    cardFlipped,
    setCardFlipped,
    pendulumState,
    currentSlingLength,
    suppressClickRef,
    handleSlingPointerDown,
    handleCardPointerMove,
    handleCardPointerLeave,
    handleCardClick,
    handleCardKeyDown,
  };
}

export default usePendulum;