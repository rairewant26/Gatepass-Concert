/**
 * Procedural concert stage renderer.
 *
 * Generates cinematic fallback artwork using
 * the browser Canvas API.
 */

import React, {
  useRef,
  useEffect,
} from "react";

// Visual configuration for each concert scene.
const PRESETS = {
  crimsonRitual: {
    sky: "#190305",
    glow: "#B91C1C",
    metal: "#A34135",
    moon: false,
  },

  goldenMonument: {
    sky: "#171006",
    glow: "#D4AF37",
    metal: "#B08D35",
    moon: false,
  },

  gazingAtMonument: {
    sky: "#100D08",
    glow: "#C89A46",
    metal: "#A88A54",
    moon: false,
  },

  xoHandSign: {
    sky: "#080808",
    glow: "#91754A",
    metal: "#B6A78C",
    moon: false,
  },

  fullMoonStage: {
    sky: "#080C13",
    glow: "#B6C0D0",
    metal: "#7B8593",
    moon: true,
  },

  chromeMaskTrench: {
    sky: "#0D1014",
    glow: "#B7B9BE",
    metal: "#C7CDD4",
    moon: false,
  },

  duskMonumentTriumph: {
    sky: "#261918",
    glow: "#C58B49",
    metal: "#D4AF37",
    moon: false,
  },

  abelXoFinale: {
    sky: "#090806",
    glow: "#D4AF37",
    metal: "#A88B42",
    moon: false,
  },
};

// Generate predictable random values for stable artwork.
function createRandom(seed) {
  let value = seed >>> 0;

  return function random() {
    value =
      (Math.imul(value, 1664525) +
        1013904223) >>> 0;

    return value / 4294967296;
  };
}

// Draw the atmospheric background.
function drawSky(ctx, width, height, scene) {
  const gradient = ctx.createLinearGradient(
    0,
    0,
    0,
    height
  );

  gradient.addColorStop(0, "#030303");
  gradient.addColorStop(0.55, scene.sky);
  gradient.addColorStop(1, "#020202");

  ctx.fillStyle = gradient;

  ctx.fillRect(
    0,
    0,
    width,
    height
  );

  const glow = ctx.createRadialGradient(
    width * 0.5,
    height * 0.45,
    0,

    width * 0.5,
    height * 0.45,
    width * 0.7
  );

  glow.addColorStop(0, `${scene.glow}55`);
  glow.addColorStop(1, "transparent");

  ctx.fillStyle = glow;

  ctx.fillRect(
    0,
    0,
    width,
    height
  );
}

// Draw the moon used by the full-moon scene.
function drawMoon(ctx, width, height, random) {
  const x = width * 0.52;
  const y = height * 0.32;

  const radius =
    Math.min(width, height) * 0.24;

  const gradient = ctx.createRadialGradient(
    x - radius * 0.3,
    y - radius * 0.3,
    0,

    x,
    y,
    radius
  );

  gradient.addColorStop(0, "#F1F0E8");
  gradient.addColorStop(0.6, "#C2C4C8");
  gradient.addColorStop(1, "#737780");

  ctx.save();

  ctx.beginPath();

  ctx.arc(
    x,
    y,
    radius,
    0,
    Math.PI * 2
  );

  ctx.fillStyle = gradient;

  ctx.fill();

  ctx.clip();

  // Add subtle crater texture.
  for (let i = 0; i < 120; i++) {
    const craterX =
      x + (random() - 0.5) * radius * 2;

    const craterY =
      y + (random() - 0.5) * radius * 2;

    const size =
      random() * radius * 0.12;

    ctx.beginPath();

    ctx.arc(
      craterX,
      craterY,
      size,
      0,
      Math.PI * 2
    );

    ctx.fillStyle =
      `rgba(45, 48, 54, ${random() * 0.2})`;

    ctx.fill();
  }

  ctx.restore();
}

// Draw a stylized metallic monument.
function drawMonument(
  ctx,
  width,
  height,
  scene
) {
  const centerX = width * 0.5;

  const baseY = height * 0.78;

  const monumentWidth =
    Math.min(width, height) * 0.24;

  const monumentHeight =
    height * 0.57;

  const topY =
    baseY - monumentHeight;

  const metal = ctx.createLinearGradient(
    centerX - monumentWidth,
    0,
    centerX + monumentWidth,
    0
  );

  metal.addColorStop(0, "#090909");
  metal.addColorStop(0.3, scene.metal);
  metal.addColorStop(0.48, "#F2E6C8");
  metal.addColorStop(0.62, scene.metal);
  metal.addColorStop(1, "#080808");

  ctx.save();

  ctx.fillStyle = metal;

  // Abstract monument silhouette.
  ctx.beginPath();

  ctx.moveTo(
    centerX - monumentWidth * 0.6,
    baseY
  );

  ctx.lineTo(
    centerX - monumentWidth * 0.3,
    topY + monumentHeight * 0.35
  );

  ctx.lineTo(
    centerX - monumentWidth * 0.55,
    topY + monumentHeight * 0.2
  );

  ctx.lineTo(
    centerX,
    topY
  );

  ctx.lineTo(
    centerX + monumentWidth * 0.55,
    topY + monumentHeight * 0.2
  );

  ctx.lineTo(
    centerX + monumentWidth * 0.3,
    topY + monumentHeight * 0.35
  );

  ctx.lineTo(
    centerX + monumentWidth * 0.6,
    baseY
  );

  ctx.closePath();

  ctx.fill();

  ctx.strokeStyle = `${scene.glow}66`;

  ctx.lineWidth = 1.5;

  ctx.stroke();

  ctx.restore();
}

// Draw the stage platform.
function drawStage(ctx, width, height, scene) {
  const stageY = height * 0.77;

  ctx.fillStyle = "#080808";

  ctx.beginPath();

  ctx.moveTo(
    width * 0.18,
    stageY
  );

  ctx.lineTo(
    width * 0.82,
    stageY
  );

  ctx.lineTo(
    width,
    height * 0.94
  );

  ctx.lineTo(
    0,
    height * 0.94
  );

  ctx.closePath();

  ctx.fill();

  ctx.strokeStyle = scene.glow;

  ctx.globalAlpha = 0.6;

  ctx.lineWidth = 2;

  ctx.beginPath();

  ctx.moveTo(
    width * 0.18,
    stageY
  );

  ctx.lineTo(
    width * 0.82,
    stageY
  );

  ctx.stroke();

  ctx.globalAlpha = 1;
}

// Draw atmospheric stage lighting.
function drawLights(
  ctx,
  width,
  height,
  scene,
  random
) {
  ctx.save();

  ctx.globalCompositeOperation = "screen";

  for (let i = 0; i < 9; i++) {
    const x =
      width * (0.1 + random() * 0.8);

    const beamWidth =
      width * (0.025 + random() * 0.06);

    const light = ctx.createLinearGradient(
      x,
      height * 0.76,
      width * 0.5,
      0
    );

    light.addColorStop(
      0,
      `${scene.glow}55`
    );

    light.addColorStop(
      1,
      "transparent"
    );

    ctx.fillStyle = light;

    ctx.beginPath();

    ctx.moveTo(
      x - beamWidth,
      height * 0.76
    );

    ctx.lineTo(
      x + beamWidth,
      height * 0.76
    );

    ctx.lineTo(
      width * random(),
      0
    );

    ctx.closePath();

    ctx.fill();
  }

  ctx.restore();
}

// Draw smoke around the stage.
function drawSmoke(
  ctx,
  width,
  height,
  scene,
  random
) {
  ctx.save();

  for (let i = 0; i < 24; i++) {
    const x = random() * width;

    const y =
      height * (0.48 + random() * 0.32);

    const radius =
      width * (0.08 + random() * 0.15);

    const smoke = ctx.createRadialGradient(
      x,
      y,
      0,
      x,
      y,
      radius
    );

    smoke.addColorStop(
      0,
      `${scene.glow}12`
    );

    smoke.addColorStop(
      1,
      "transparent"
    );

    ctx.fillStyle = smoke;

    ctx.fillRect(
      x - radius,
      y - radius,
      radius * 2,
      radius * 2
    );
  }

  ctx.restore();
}

// Draw audience silhouettes and phone lights.
function drawCrowd(
  ctx,
  width,
  height,
  random
) {
  const crowdY = height * 0.88;

  for (let i = 0; i < 100; i++) {
    const x = random() * width;

    const y =
      crowdY + random() * height * 0.1;

    const radius =
      3 + random() * 8;

    ctx.fillStyle = "#030303";

    ctx.beginPath();

    ctx.arc(
      x,
      y,
      radius,
      0,
      Math.PI * 2
    );

    ctx.fill();

    ctx.fillRect(
      x - radius,
      y,
      radius * 2,
      height - y
    );

    if (random() > 0.8) {
      ctx.fillStyle =
        "rgba(245, 235, 210, 0.65)";

      ctx.fillRect(
        x + radius,
        y - radius * 2,
        2,
        3
      );
    }
  }
}

// Draw floating golden or crimson sparks.
function drawParticles(
  ctx,
  width,
  height,
  scene,
  random
) {
  ctx.save();

  ctx.fillStyle = scene.glow;

  for (let i = 0; i < 100; i++) {
    const x = random() * width;

    const y = random() * height * 0.8;

    const size =
      0.4 + random() * 1.7;

    ctx.globalAlpha =
      random() * 0.55;

    ctx.beginPath();

    ctx.arc(
      x,
      y,
      size,
      0,
      Math.PI * 2
    );

    ctx.fill();
  }

  ctx.restore();
}

// Draw the finale screen.
function drawFinale(ctx, width, height) {
  ctx.save();

  ctx.textAlign = "center";

  ctx.textBaseline = "middle";

  ctx.fillStyle = "#D4AF37";

  ctx.shadowColor = "#D4AF37";

  ctx.shadowBlur = 18;

  ctx.font =
    `italic ${Math.min(width, height) * 0.18}px Georgia`;

  ctx.fillText(
    "Abel XO",
    width * 0.5,
    height * 0.4
  );

  ctx.restore();
}

// Add a dark cinematic vignette.
function drawVignette(ctx, width, height) {
  const radius =
    Math.max(width, height) * 0.7;

  const gradient = ctx.createRadialGradient(
    width / 2,
    height / 2,
    radius * 0.2,

    width / 2,
    height / 2,
    radius
  );

  gradient.addColorStop(
    0,
    "transparent"
  );

  gradient.addColorStop(
    1,
    "rgba(0,0,0,0.88)"
  );

  ctx.fillStyle = gradient;

  ctx.fillRect(
    0,
    0,
    width,
    height
  );
}

/**
 * Render a procedural concert scene.
 */
export function AtmosphericStageCanvas({
  preset = "goldenMonument",
  className = "",
  style = {},
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    const scene =
      PRESETS[preset] ||
      PRESETS.goldenMonument;

    let frame = null;

    // Render the complete scene at the current size.
    function draw() {
      const rect =
        canvas.getBoundingClientRect();

      const width = Math.max(
        1,
        rect.width
      );

      const height = Math.max(
        1,
        rect.height
      );

      // Limit pixel density to control GPU memory.
      const dpr = Math.min(
        window.devicePixelRatio || 1,
        2
      );

      canvas.width =
        Math.round(width * dpr);

      canvas.height =
        Math.round(height * dpr);

      ctx.setTransform(
        dpr,
        0,
        0,
        dpr,
        0,
        0
      );

      const seed = Array.from(preset)
        .reduce(
          (sum, char) =>
            sum + char.charCodeAt(0),
          0
        );

      const random = createRandom(seed);

      drawSky(
        ctx,
        width,
        height,
        scene
      );

      drawLights(
        ctx,
        width,
        height,
        scene,
        random
      );

      if (scene.moon) {
        drawMoon(
          ctx,
          width,
          height,
          random
        );
      } else if (
        preset === "abelXoFinale"
      ) {
        drawFinale(
          ctx,
          width,
          height
        );
      } else {
        drawMonument(
          ctx,
          width,
          height,
          scene
        );
      }

      drawSmoke(
        ctx,
        width,
        height,
        scene,
        random
      );

      drawStage(
        ctx,
        width,
        height,
        scene
      );

      drawCrowd(
        ctx,
        width,
        height,
        random
      );

      drawParticles(
        ctx,
        width,
        height,
        scene,
        random
      );

      drawVignette(
        ctx,
        width,
        height
      );

      frame = null;
    }

    // Schedule a redraw without excessive rendering.
    function scheduleDraw() {
      if (frame !== null) {
        cancelAnimationFrame(frame);
      }

      frame = requestAnimationFrame(draw);
    }

    scheduleDraw();

    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(scheduleDraw)
        : null;

    observer?.observe(canvas);

    window.addEventListener(
      "resize",
      scheduleDraw
    );

    // Release observers and pending animation frames.
    return () => {
      observer?.disconnect();

      window.removeEventListener(
        "resize",
        scheduleDraw
      );

      if (frame !== null) {
        cancelAnimationFrame(frame);
      }
    };
  }, [preset]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={`Atmospheric concert scene: ${preset}`}
      className={`
        block w-full h-full
        ${className}
      `}
      style={style}
    />
  );
}

export default AtmosphericStageCanvas;