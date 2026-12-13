/**
 * Manages concert photography.
 *
 * Supports bundled public images,
 * temporary local image uploads
 * and procedural image fallbacks.
 */

import {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";

import {
  CONCERT_IMAGES,
  DEFAULT_HERO_IMAGE,
  getConcertImageUrl,
  getAssetKeyFromFilename,
} from "../data/concertImages.js";

const MAX_FILE_SIZE =
  10 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

export function useConcertPhotos() {
  const [resolvedPhotos, setResolvedPhotos] =
    useState({});

  const [heroShowcaseKey, setHeroShowcaseKey] =
    useState(DEFAULT_HERO_IMAGE);

  const [photoError, setPhotoError] =
    useState("");

  const photoInputRef = useRef(null);

  const uploadedUrlsRef = useRef({});

  /**
   * Check whether bundled concert images exist.
   */
  useEffect(() => {
    let active = true;

    const images = [];

    Object.keys(CONCERT_IMAGES)
      .forEach((assetKey) => {
        const image = new Image();

        images.push(image);

        const url =
          getConcertImageUrl(assetKey);

        image.onload = () => {
          if (!active) return;

          setResolvedPhotos((previous) => ({
            ...previous,

            [assetKey]:
              uploadedUrlsRef.current[assetKey] ||
              url,
          }));
        };

        image.onerror = () => {
          // ConcertPhoto will render its fallback.
        };

        image.src = url;
      });

    return () => {
      active = false;

      images.forEach((image) => {
        image.onload = null;
        image.onerror = null;
      });
    };
  }, []);

  /**
   * Release temporary image URLs when unmounted.
   */
  useEffect(() => {
    return () => {
      Object.values(
        uploadedUrlsRef.current
      ).forEach((url) => {
        URL.revokeObjectURL(url);
      });

      uploadedUrlsRef.current = {};
    };
  }, []);

  /**
   * Change the photograph displayed in the hero.
   */
  const selectHeroImage = useCallback(
    (assetKey) => {
      if (CONCERT_IMAGES[assetKey]) {
        setHeroShowcaseKey(assetKey);
      }
    },
    []
  );

  /**
   * Process photographs selected by the user.
   *
   * Uploaded images remain local to the browser.
   */
  const handlePhotoUpload = useCallback(
    (event) => {
      const files = Array.from(
        event.target.files || []
      );

      if (!files.length) return;

      setPhotoError("");

      const updates = {};

      const errors = [];

      const assetKeys =
        Object.keys(CONCERT_IMAGES);

      files.forEach((file, index) => {
        if (
          !ALLOWED_TYPES.includes(file.type)
        ) {
          errors.push(
            `${file.name}: unsupported image type.`
          );

          return;
        }

        if (file.size > MAX_FILE_SIZE) {
          errors.push(
            `${file.name}: exceeds 10 MB.`
          );

          return;
        }

        const assetKey =
          getAssetKeyFromFilename(file.name) ||
          assetKeys[index];

        if (!assetKey) return;

        const previousUrl =
          uploadedUrlsRef.current[assetKey];

        if (previousUrl) {
          URL.revokeObjectURL(previousUrl);
        }

        const url =
          URL.createObjectURL(file);

        uploadedUrlsRef.current[assetKey] =
          url;

        updates[assetKey] = url;
      });

      setResolvedPhotos((previous) => ({
        ...previous,
        ...updates,
      }));

      if (errors.length) {
        setPhotoError(errors.join(" "));
      }

      // Allow the same file to be selected again.
      event.target.value = "";
    },
    []
  );

  /**
   * Open the hidden photograph picker.
   */
  const openPhotoPicker = useCallback(() => {
    photoInputRef.current?.click();
  }, []);

  return {
    resolvedPhotos,
    heroShowcaseKey,

    setHeroShowcaseKey:
      selectHeroImage,

    photoError,
    photoInputRef,
    handlePhotoUpload,
    openPhotoPicker,
  };
}

export default useConcertPhotos;