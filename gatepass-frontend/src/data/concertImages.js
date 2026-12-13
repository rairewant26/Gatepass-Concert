/**
 * Concert photography manifest.
 * Images are stored in the public directory.
 */

export const CONCERT_IMAGES = Object.freeze({
  crimsonRitual: {
    filename: "1_2.jpg",
    alt: "Crimson concert stage with a towering chrome statue",
    focal: "46% 42%",
    preset: "crimsonRitual",
  },

  goldenMonument: {
    filename: "2_2.jpg",
    alt: "Golden monument surrounded by stadium smoke",
    focal: "50% 38%",
    preset: "goldenMonument",
  },

  gazingAtMonument: {
    filename: "3_2.jpg",
    alt: "The Weeknd gazing toward the golden monument",
    focal: "52% 40%",
    preset: "gazingAtMonument",
  },

  xoHandSign: {
    filename: "4_2.jpg",
    alt: "The Weeknd making the XO hand sign",
    focal: "52% 22%",
    preset: "xoHandSign",
  },

  fullMoonStage: {
    filename: "5_2.jpg",
    alt: "Concert stage with a massive full moon",
    focal: "50% 42%",
    preset: "fullMoonStage",
  },

  chromeMaskTrench: {
    filename: "6_2.jpg",
    alt: "The Weeknd wearing a chrome mask and white trench coat",
    focal: "48% 20%",
    preset: "chromeMaskTrench",
  },

  duskMonumentTriumph: {
    filename: "7_2.jpg",
    alt: "Golden monument beneath dusk clouds",
    focal: "42% 38%",
    preset: "duskMonumentTriumph",
  },

  abelXoFinale: {
    filename: "8_2.jpg",
    alt: "Golden Abel XO calligraphy on the stadium screen",
    focal: "50% 44%",
    preset: "abelXoFinale",
  },
});

export const DEFAULT_HERO_IMAGE = "goldenMonument";

export const HERO_SHOWCASE_TABS = Object.freeze([
  { key: "goldenMonument", label: "MONUMENT" },
  { key: "crimsonRitual", label: "RITUAL" },
  { key: "fullMoonStage", label: "MOON" },
  { key: "gazingAtMonument", label: "ASCENSION" },
]);

// Return the public URL for a concert photograph.
export function getConcertImageUrl(assetKey) {
  const image = CONCERT_IMAGES[assetKey];

  if (!image) return "";

  return `${import.meta.env.BASE_URL}${image.filename}`;
}

// Match an uploaded filename to its photograph identifier.
export function getAssetKeyFromFilename(filename) {
  const normalized = String(filename).toLowerCase();

  return (
    Object.keys(CONCERT_IMAGES).find(
      (key) =>
        CONCERT_IMAGES[key].filename.toLowerCase() ===
        normalized
    ) || null
  );
}