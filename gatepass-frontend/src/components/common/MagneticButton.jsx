/**
 * Magnetic button that moves slightly toward the cursor.
 * Supports normal button properties and reduced motion.
 */

import React, { useState, useEffect } from "react";

export function MagneticButton({
  children,
  onClick,
  type = "button",
  disabled = false,
  className = "",
  strength = 0.24,
  style = {},
  ...props
}) {
  const [offset, setOffset] = useState({
    x: 0,
    y: 0,
  });

  // Reset the button to its original position.
  function resetPosition() {
    setOffset({ x: 0, y: 0 });
  }

  // Calculate movement relative to the button center.
  function handlePointerMove(event) {
    if (
      disabled ||
      event.pointerType === "touch" ||
      window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches
    ) {
      return;
    }

    const rect =
      event.currentTarget.getBoundingClientRect();

    const centerX =
      rect.left + rect.width / 2 - offset.x;

    const centerY =
      rect.top + rect.height / 2 - offset.y;

    setOffset({
      x: (event.clientX - centerX) * strength,
      y: (event.clientY - centerY) * strength,
    });
  }

  // Reset movement when the button becomes disabled.
  useEffect(() => {
    if (disabled) {
      setOffset({ x: 0, y: 0 });
    }
  }, [disabled]);

  return (
    <button
      {...props}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetPosition}
      onBlur={resetPosition}
      className={`
        relative
        transition-transform duration-200
        ease-out
        disabled:opacity-50
        disabled:cursor-not-allowed
        ${className}
      `}
      style={{
        ...style,
        translate: `${offset.x}px ${offset.y}px`,
      }}
    >
      {children}
    </button>
  );
}

export default MagneticButton;