/**
 * Interactive hanging credential physics.
 *
 * Supports swinging, elastic stretching,
 * pointer-responsive tilt and card flipping.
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

// Restrict a value to a specified range.
function clamp(value, min, max) {
  return Math.max(
    min,
    Math.min(max, value)
  );
}

export function usePendulum(
  isTouchDevice = false
) {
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
    useState({
      x: 0,
      y: 0,
    });

  const [pendulumState, setPendulumState] =
    useState({
      angle: 0,
      stretch: 0,
    });

  /**
   * Update the visual pendulum position.
   */
  const publishPhysics = useCallback(() => {
    const physics = physicsRef.current;

    setPendulumState({
      angle: physics.angle,
      stretch: physics.stretch,
    });
  }, []);

  /**
   * Stop an existing animation.
   */
  const stopAnimation = useCallback(() => {
    if (animationRef.current !== null) {
      cancelAnimationFrame(
        animationRef.current
      );

      animationRef.current = null;
    }
  }, []);

  /**
   * Simulate a damped pendulum and elastic spring.
   */
  const startAnimation = useCallback(() => {
    stopAnimation();

    let previousTime = null;

    function animate(timestamp) {
      const physics = physicsRef.current;

      const delta = previousTime === null
        ? 1
        : clamp(
            (timestamp - previousTime) / 16.67,
            0.25,
            2
          );

      previousTime = timestamp;

      // Gravity pulls the card toward the center.
      physics.velocity +=
        -physics.angle * 0.042 * delta;

      // Damping gradually removes swinging energy.
      physics.velocity *=
        Math.pow(0.965, delta);

      physics.angle +=
        physics.velocity * delta;

      // The elastic strap returns to its base length.
      physics.stretchVelocity +=
        -physics.stretch * 0.095 * delta;

      physics.stretchVelocity *=
        Math.pow(0.85, delta);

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
  }, [
    stopAnimation,
    publishPhysics,
  ]);

  /**
   * Begin dragging the hanging credential.
   */
  const handleSlingPointerDown = useCallback(
    (event) => {
      if (
        event.button !== undefined &&
        event.button !== 0
      ) {
        return;
      }

      stopAnimation();

      suppressClickRef.current = false;

      dragRef.current = {
        pointerId: event.pointerId,

        startX: event.clientX,

        startY: event.clientY,

        lastAngle:
          physicsRef.current.angle,

        lastStretch:
          physicsRef.current.stretch,

        startAngle:
          physicsRef.current.angle,

        startStretch:
          physicsRef.current.stretch,

        lastTime: performance.now(),

        moved: false,
      };

      event.currentTarget
        .setPointerCapture?.(
          event.pointerId
        );
    },
    [stopAnimation]
  );

  /**
   * Process pointer movement and release.
   */
  useEffect(() => {
    function handleMove(event) {
      const drag = dragRef.current;

      if (
        !drag ||
        event.pointerId !== drag.pointerId
      ) {
        return;
      }

      const deltaX =
        event.clientX - drag.startX;

      const deltaY =
        event.clientY - drag.startY;

      if (
        Math.abs(deltaX) > 5 ||
        Math.abs(deltaY) > 5
      ) {
        drag.moved = true;

        suppressClickRef.current = true;
      }

      const angle = clamp(
        drag.startAngle + deltaX * 0.18,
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

      physics.velocity = clamp(
        (angle - drag.lastAngle) *
          (16.67 / deltaTime),

        -12,
        12
      );

      physics.stretchVelocity = clamp(
        (stretch - drag.lastStretch) *
          (16.67 / deltaTime),

        -20,
        20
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

      if (drag.moved) {
        suppressClickRef.current = true;

        startAnimation();
      } else {
        suppressClickRef.current = false;
      }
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

  /**
   * Tilt the credential toward the pointer.
   */
  const handleCardPointerMove = useCallback(
    (event) => {
      if (
        isTouchDevice ||
        dragRef.current ||
        !cardRef.current
      ) {
        return;
      }

      const rect =
        cardRef.current.getBoundingClientRect();

      const x =
        (event.clientX - rect.left) /
        rect.width;

      const y =
        (event.clientY - rect.top) /
        rect.height;

      setCardTilt({
        x: clamp(
          (0.5 - y) * 18,
          -9,
          9
        ),

        y: clamp(
          (x - 0.5) * 18,
          -9,
          9
        ),
      });
    },
    [isTouchDevice]
  );

  /**
   * Reset tilt when the pointer leaves.
   */
  const handleCardPointerLeave =
    useCallback(() => {
      setCardTilt({
        x: 0,
        y: 0,
      });
    }, []);

  /**
   * Flip the card unless the click came from dragging.
   */
  const handleCardClick = useCallback(() => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;

      return;
    }

    setCardFlipped(
      (previous) => !previous
    );
  }, []);

  /**
   * Allow keyboard users to flip the credential.
   */
  const handleCardKeyDown = useCallback(
    (event) => {
      if (
        event.key === "Enter" ||
        event.key === " "
      ) {
        event.preventDefault();

        handleCardClick();
      }
    },
    [handleCardClick]
  );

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