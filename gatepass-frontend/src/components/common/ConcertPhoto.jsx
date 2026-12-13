/**
 * Displays a concert photograph.
 * Uses a procedural Canvas fallback if the image is unavailable.
 */

import React, {
  useContext,
  useState,
} from "react";

import {
  CONCERT_IMAGES,
} from "../../data/concertImages.js";

import StagePhotoContext
  from "../../context/StagePhotoContext.js";

import AtmosphericStageCanvas
  from "./AtmosphericStageCanvas.jsx";

export function ConcertPhoto({
  assetKey,
  className = "",
  style = {},
  objectPosition,
}) {
  const photos = useContext(StagePhotoContext);

  const [failedSrc, setFailedSrc] =
    useState(null);

  // Resolve the requested photograph configuration.
  const image =
    CONCERT_IMAGES[assetKey] ||
    CONCERT_IMAGES.goldenMonument;

  const src = photos[assetKey];

  // Render the fallback when the photograph is unavailable.
  if (!src || failedSrc === src) {
    return (
      <AtmosphericStageCanvas
        preset={image.preset}
        className={className}
        style={style}
      />
    );
  }

  return (
    <img
      src={src}
      alt={image.alt}
      draggable={false}
      decoding="async"
      onError={() => setFailedSrc(src)}
      className={`
        block w-full h-full
        object-cover
        ${className}
      `}
      style={{
        objectPosition:
          objectPosition ||
          image.focal ||
          "center",

        ...style,
      }}
    />
  );
}

export default ConcertPhoto;