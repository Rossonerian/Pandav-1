export type GlassBackgroundPreset = "bands" | "aurora";

export const GLASS_BACKGROUND_PRESETS: {
  id: GlassBackgroundPreset;
  label: string;
}[] = [
  { id: "bands", label: "Bands" },
  { id: "aurora", label: "Aurora" },
];

type BackgroundFrame = {
  width: number;
  height: number;
  timeMs: number;
  isDark: boolean;
  preset?: GlassBackgroundPreset;
};

const BAND_WIDTH = 92;
const BAND_COLORS = {
  light: [
    "oklch(0.78 0.16 300)",
    "oklch(0.8 0.14 220)",
    "oklch(0.86 0.13 165)",
    "oklch(0.88 0.14 85)",
    "oklch(0.78 0.17 20)",
  ],
  dark: [
    "oklch(0.42 0.18 300)",
    "oklch(0.4 0.15 230)",
    "oklch(0.45 0.13 170)",
    "oklch(0.5 0.14 80)",
    "oklch(0.42 0.17 20)",
  ],
};
const BAND_PERIOD = BAND_WIDTH * BAND_COLORS.light.length;
const bandPatterns = new WeakMap<CanvasRenderingContext2D, {
  light: CanvasPattern;
  dark: CanvasPattern;
}>();

function createSurface(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const canvas = ctx.canvas.ownerDocument.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext("2d")!;
}

function createBandPattern(ctx: CanvasRenderingContext2D, isDark: boolean) {
  const tile = createSurface(ctx, BAND_PERIOD, 1);
  tile.fillStyle = isDark ? "oklch(0.16 0.02 265)" : "oklch(0.97 0.006 260)";
  tile.fillRect(0, 0, BAND_PERIOD, 1);

  const colors = isDark ? BAND_COLORS.dark : BAND_COLORS.light;
  tile.globalAlpha = isDark ? 0.7 : 0.55;
  for (let index = 0; index < colors.length; index++) {
    tile.fillStyle = colors[index];
    tile.fillRect(index * BAND_WIDTH, 0, BAND_WIDTH / 2, 1);
  }
  return ctx.createPattern(tile.canvas, "repeat")!;
}

function drawBands(ctx: CanvasRenderingContext2D, frame: BackgroundFrame) {
  let patterns = bandPatterns.get(ctx);
  if (!patterns) {
    patterns = { light: createBandPattern(ctx, false), dark: createBandPattern(ctx, true) };
    bandPatterns.set(ctx, patterns);
  }

  const { width, height, timeMs, isDark } = frame;
  const span = width + height;
  const shift = (timeMs * 0.018 - span) % BAND_PERIOD;

  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.rotate(-Math.PI / 5);
  ctx.translate(shift, 0);
  ctx.fillStyle = isDark ? patterns.dark : patterns.light;
  ctx.fillRect(-span - shift, -span, span * 2, span * 2);
  ctx.restore();
}

type Curtain = {
  base: number;
  length: number;
  amp: number;
  freq: number;
  speed: number;
  phase: number;
  alpha: number;
  fan: number;
  dark: [string, string, string];
  light: [string, string, string];
};

const CURTAINS: Curtain[] = [
  // The taller, slower violet curtain sits behind the green curtain.
  {
    base: 0.8,
    length: 0.85,
    amp: 0.05,
    freq: 1.1,
    speed: 0.05,
    phase: 2.2,
    alpha: 0.65,
    fan: 0.55,
    dark: ["oklch(0.72 0.22 330)", "oklch(0.62 0.24 315)", "oklch(0.5 0.22 295)"],
    light: ["oklch(0.66 0.22 340)", "oklch(0.61 0.2 315)", "oklch(0.65 0.15 290)"],
  },
  {
    base: 0.9,
    length: 0.72,
    amp: 0.06,
    freq: 1.7,
    speed: 0.08,
    phase: 0,
    alpha: 0.75,
    fan: 0.4,
    dark: ["oklch(0.9 0.22 150)", "oklch(0.78 0.2 160)", "oklch(0.6 0.14 190)"],
    light: ["oklch(0.72 0.22 150)", "oklch(0.67 0.17 165)", "oklch(0.67 0.12 200)"],
  },
];

const STARS = Array.from({ length: 140 }, (_, index) => {
  const a = Math.sin(index * 12.9898) * 43758.5453;
  const b = Math.sin(index * 78.233) * 12345.6789;
  return {
    x: a - Math.floor(a),
    y: (b - Math.floor(b)) * 0.85,
    size: index % 9 === 0 ? 1.8 : index % 3 === 0 ? 1.2 : 0.8,
    phase: index * 1.7,
  };
});

type AuroraLayers = {
  height: number;
  isDark: boolean;
  sky: CanvasGradient;
  rays: HTMLCanvasElement[];
  curtains: CanvasRenderingContext2D;
};

const auroraLayers = new WeakMap<CanvasRenderingContext2D, AuroraLayers>();

function createRay(ctx: CanvasRenderingContext2D, [bottom, middle, top]: Curtain["dark"]) {
  const ray = createSurface(ctx, 1, 128);
  const gradient = ray.createLinearGradient(0, 0, 0, ray.canvas.height);

  gradient.addColorStop(0, top.replace(")", " / 0)"));
  gradient.addColorStop(0.35, top);
  gradient.addColorStop(0.75, middle);
  gradient.addColorStop(0.97, bottom);
  gradient.addColorStop(1, bottom.replace(")", " / 0)"));
  ray.fillStyle = gradient;
  ray.fillRect(0, 0, 1, ray.canvas.height);
  return ray.canvas;
}

function createSky(ctx: CanvasRenderingContext2D, height: number, isDark: boolean) {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  if (isDark) {
    sky.addColorStop(0, "oklch(0.12 0.03 275)");
    sky.addColorStop(0.55, "oklch(0.15 0.04 260)");
    sky.addColorStop(1, "oklch(0.18 0.05 220)");
  } else {
    sky.addColorStop(0, "oklch(0.86 0.036 275)");
    sky.addColorStop(0.55, "oklch(0.89 0.034 243)");
    sky.addColorStop(1, "oklch(0.92 0.035 185)");
  }
  return sky;
}

function getAuroraLayers(ctx: CanvasRenderingContext2D, frame: BackgroundFrame) {
  const { width, height, isDark } = frame;
  const layerWidth = Math.max(16, Math.ceil(width / 3));
  const layerHeight = Math.max(16, Math.ceil(height / 8));
  let layers = auroraLayers.get(ctx);
  if (!layers || layers.height !== height || layers.isDark !== isDark) {
    layers = {
      height,
      isDark,
      sky: createSky(ctx, height, isDark),
      rays: CURTAINS.map((curtain) => createRay(ctx, isDark ? curtain.dark : curtain.light)),
      curtains: layers?.curtains ?? createSurface(ctx, layerWidth, layerHeight),
    };
    auroraLayers.set(ctx, layers);
  }
  const canvas = layers.curtains.canvas;
  if (canvas.width !== layerWidth) canvas.width = layerWidth;
  if (canvas.height !== layerHeight) canvas.height = layerHeight;
  return layers;
}

function drawStars(ctx: CanvasRenderingContext2D, frame: BackgroundFrame) {
  const { width, height, timeMs } = frame;
  const twinkle = timeMs * 0.0007;
  ctx.fillStyle = "oklch(0.96 0.02 250)";
  for (const star of STARS) {
    ctx.globalAlpha = 0.45 + 0.35 * Math.sin(twinkle + star.phase);
    ctx.fillRect(star.x * width, star.y * height, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function drawCurtain(
  ctx: CanvasRenderingContext2D,
  curtain: Curtain,
  ray: HTMLCanvasElement,
  frame: BackgroundFrame,
) {
  const { width, height } = ctx.canvas;
  const drift = frame.timeMs * 0.001 * curtain.speed;
  const maxLength = curtain.length * height;
  const alpha = frame.isDark ? curtain.alpha : curtain.alpha + 0.23;
  for (let x = 0; x < width; x++) {
    const u = x / width;
    const y = height * (
      curtain.base +
      curtain.amp * Math.sin(u * curtain.freq * 6.283 + drift * 5 + curtain.phase) +
      curtain.amp * 0.6 * Math.sin(u * curtain.freq * 15.7 - drift * 8)
    );
    // Fine ridges follow broad, slowly moving folds.
    const r1 = 0.5 + 0.5 * Math.sin(u * 131 + drift * 14 + curtain.phase * 3);
    const r2 = 0.5 + 0.5 * Math.sin(u * 57.3 - drift * 9 + curtain.phase);
    const streak = 0.4 + 0.6 * (0.6 * r1 * r1 + 0.4 * r2 * r2 * r2);
    const sheet = 0.5 + 0.5 * Math.sin(u * 4.3 + drift * 2.5 + curtain.phase);
    const fold = 0.25 + 0.75 * sheet * sheet;
    const length = maxLength * (0.7 + 0.3 * Math.sin(u * 5 + drift * 2 + curtain.phase));
    // Fan the rays outward above the lower edge.
    const shear = (u - 0.5) * curtain.fan + 0.08 * Math.sin(drift * 2 + u * 3);
    ctx.globalAlpha = alpha * streak * fold;
    ctx.setTransform(1, 0, shear, length / maxLength, x - shear * maxLength, y - length);
    ctx.drawImage(ray, 0, 0, 1.3, maxLength);
  }
}

function drawAurora(ctx: CanvasRenderingContext2D, frame: BackgroundFrame) {
  const { width, height, isDark } = frame;
  const { sky, rays, curtains } = getAuroraLayers(ctx, frame);
  ctx.save();
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  if (isDark) drawStars(ctx, frame);

  // The long rays only need a fraction of the backdrop's resolution.
  curtains.save();
  curtains.clearRect(0, 0, curtains.canvas.width, curtains.canvas.height);
  curtains.globalCompositeOperation = isDark ? "lighter" : "source-over";
  for (let index = 0; index < CURTAINS.length; index++) {
    drawCurtain(curtains, CURTAINS[index], rays[index], frame);
  }
  curtains.restore();

  ctx.globalCompositeOperation = isDark ? "screen" : "multiply";
  ctx.drawImage(curtains.canvas, 0, 0, width, height);
  ctx.restore();
}

/** Paints the visible backdrop and source texture for the glass layer. */
export function drawGlassPageBackground(ctx: CanvasRenderingContext2D, frame: BackgroundFrame) {
  if (frame.preset === "aurora") {
    drawAurora(ctx, frame);
  } else {
    drawBands(ctx, frame);
  }
}
