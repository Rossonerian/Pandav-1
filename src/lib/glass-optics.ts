export type GlassSurface = "squircle" | "circle" | "concave" | "lip";

export interface GlassOptics {
  /** 1.0 air, 1.33 water, 1.5 glass, 2.42 diamond. */
  refractionIndex: number;
  /** Bezel band as a fraction of the pane's shorter side (0–0.5). */
  bezelWidth: number;
  /** Glass height relative to the bezel. Higher bends more. */
  thickness: number;
  /** Bezel cross-section. Squircle is the Apple-style default. */
  surface: GlassSurface;
  /** Overall displacement multiplier. */
  effectScale: number;
  /** Direction the light comes from, in degrees (225 = top left). */
  lightAngle: number;
}

export const DEFAULT_OPTICS: GlassOptics = {
  refractionIndex: 1.5,
  bezelWidth: 0.15,
  thickness: 0.8,
  surface: "squircle",
  effectScale: 1,
  lightAngle: 225,
};

export const SURFACE_INDEX: Record<GlassSurface, number> = {
  squircle: 0,
  circle: 1,
  concave: 2,
  lip: 3,
};

/** Specular strength added on top of the refracted backdrop. */
export const SPECULAR_STRENGTH = 0.25;

function smootherstep(t: number) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * x * (x * (x * 6 - 15) + 10);
}

function squircle(t: number) {
  return Math.pow(Math.max(1e-12, 1 - (1 - t) ** 4), 0.25);
}

export const SURFACES: Record<GlassSurface, (t: number) => number> = {
  circle: (t) => Math.sqrt(Math.max(0, 1 - (1 - t) ** 2)),
  squircle,
  concave: (t) => 1 - squircle(t),
  lip: (t) => {
    const s = smootherstep(t);
    return squircle(t) * (1 - s) + (1 - squircle(t)) * s;
  },
};

/** Central-difference slope of a surface (same step as the shader). */
export function surfaceSlope(fn: (t: number) => number, t: number) {
  const dt = 0.0005;
  return (fn(Math.min(1, t + dt)) - fn(Math.max(0, t - dt))) / (2 * dt);
}

export function smoothstep(edge0: number, edge1: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0 || 1)));
  return t * t * (3 - 2 * t);
}

/** Interior lens strength (fraction of the offset from the pane centre). */
export function lensStrength(optics: GlassOptics) {
  return (0.02 + 0.03 * optics.thickness) * optics.effectScale;
}

/** Unit light vector from the light angle (z is toward the viewer). */
export function lightVector(angle: number): [number, number, number] {
  const radians = (angle * Math.PI) / 180;
  const x = Math.cos(radians) * 0.707;
  const y = Math.sin(radians) * 0.707;
  const z = 0.7;
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
}

/** Snell's law displacement for one point of the bezel (t: 0 edge → 1 in). */
function refract(h: number, slope: number, ior: number) {
  if (Math.abs(slope) < 1e-10 || h < 1e-10) return 0;
  const alpha = Math.atan(Math.abs(slope));
  const sinA = Math.sin(alpha);
  const cosA = Math.cos(alpha);
  const sinT = sinA / ior;
  if (sinT >= 1) return 0;
  const cosT = Math.sqrt(1 - sinT * sinT);
  const rx = sinA * (cosT - cosA / ior);
  const ry = -((sinA * sinA) / ior + cosT * cosA);
  return Math.abs((rx * h) / Math.abs(ry));
}

export interface RefractionProfile {
  /** Displacement along the bezel, normalised to 0–1. */
  magnitudes: Float64Array;
  /** Peak raw displacement (the shader divides by it). */
  maxMag: number;
}

const profileCache = new Map<string, RefractionProfile>();

/** Bezel refraction profile, cached per surface, thickness and index. */
export function refractionProfile(optics: GlassOptics, samples = 512) {
  const key = `${optics.surface}|${optics.thickness}|${optics.refractionIndex}|${samples}`;
  const cached = profileCache.get(key);
  if (cached) return cached;

  const fn = SURFACES[optics.surface] ?? squircle;
  const raw = new Float64Array(samples);
  let maxMag = 0;
  for (let i = 0; i < samples; i++) {
    const t = i / (samples - 1);
    const h = optics.thickness * fn(t);
    const slope = optics.thickness * surfaceSlope(fn, t);
    raw[i] = refract(h, slope, optics.refractionIndex);
    maxMag = Math.max(maxMag, raw[i]);
  }
  const magnitudes = raw.map((value) => (maxMag > 0 ? value / maxMag : 0));
  const profile = { magnitudes, maxMag: maxMag > 0 ? maxMag : 1 };
  profileCache.set(key, profile);
  return profile;
}

function sampleProfile(magnitudes: Float64Array, t: number) {
  const n = magnitudes.length;
  const f = Math.max(0, Math.min(1, t)) * (n - 1);
  const lo = Math.min(Math.floor(f), n - 2);
  const frac = f - lo;
  return magnitudes[lo] * (1 - frac) + magnitudes[lo + 1] * frac;
}

/** Signed distance (positive inside) and inward unit normal of a rounded rect. */
export function roundedRectField(
  px: number,
  py: number,
  rect: { halfWidth: number; halfHeight: number; radius: number },
) {
  const { halfWidth, halfHeight, radius } = rect;
  const dx = Math.abs(px) - (halfWidth - radius);
  const dy = Math.abs(py) - (halfHeight - radius);
  const ox = Math.max(dx, 0);
  const oy = Math.max(dy, 0);
  const outside = Math.hypot(ox, oy);
  const dist = -(outside - radius + Math.min(Math.max(dx, dy), 0));

  let nx = 0;
  let ny = 0;
  if (outside > 1e-9) {
    nx = -(ox * Math.sign(px)) / outside;
    ny = -(oy * Math.sign(py)) / outside;
  } else if (dx > dy) {
    nx = -Math.sign(px);
  } else {
    ny = -Math.sign(py);
  }
  return { dist, nx, ny };
}

export interface PaneShape {
  width: number;
  height: number;
  radius: number;
}

export interface PaneOpticsSample {
  /** Backdrop offset in CSS px (sample the backdrop at p + offset). */
  dx: number;
  dy: number;
  /** Specular intensity, 0–1 (added as `SPECULAR_STRENGTH × value`). */
  specular: number;
}

type PaneContext = {
  shape: { halfWidth: number; halfHeight: number; radius: number };
  bezel: number;
  minSide: number;
  lens: number;
  profile: RefractionProfile;
  slopeFn: (t: number) => number;
  light: [number, number, number];
  optics: GlassOptics;
};

export function paneContext(shape: PaneShape, optics: GlassOptics): PaneContext {
  const minSide = Math.max(1, Math.min(shape.width, shape.height));
  return {
    shape: {
      halfWidth: shape.width / 2,
      halfHeight: shape.height / 2,
      radius: Math.min(Math.max(shape.radius, 0), minSide / 2),
    },
    bezel: Math.max(1, optics.bezelWidth * minSide),
    minSide,
    lens: lensStrength(optics),
    profile: refractionProfile(optics),
    slopeFn: SURFACES[optics.surface] ?? squircle,
    light: lightVector(optics.lightAngle),
    optics,
  };
}

/** Bezel specular: rim glow plus a directional highlight. */
function bezelSpecular(ctx: PaneContext, t: number, nx: number, ny: number) {
  const slope = surfaceSlope(ctx.slopeFn, t) * ctx.optics.thickness;
  const [x, y, z] = [-nx * slope, -ny * slope, 1];
  const length = Math.hypot(x, y, z);
  const rim = Math.pow(1 - z / length, 2.5);
  const [lx, ly, lz] = ctx.light;
  const direct = Math.max(0, -(x * lx + y * ly + z * lz) / length);
  return rim * 0.6 + direct * 0.4;
}

/**
 * Optics at a point `(px, py)` in CSS px from the pane centre. Matches the
 * WebGL fragment shader term for term.
 */
export function samplePaneOptics(
  ctx: PaneContext,
  px: number,
  py: number,
): PaneOpticsSample | null {
  const { dist, nx, ny } = roundedRectField(px, py, ctx.shape);
  if (dist <= 0) return null;

  const interior = smoothstep(ctx.bezel, 0.5 * ctx.minSide, dist) * ctx.lens;
  if (dist >= ctx.bezel) {
    return { dx: px * interior, dy: py * interior, specular: 0 };
  }

  const t = dist / ctx.bezel;
  const shift = sampleProfile(ctx.profile.magnitudes, t) * ctx.bezel * ctx.optics.effectScale;
  return {
    dx: nx * shift,
    dy: ny * shift,
    specular: bezelSpecular(ctx, t, nx, ny),
  };
}

export interface PaneMaps {
  /** RGBA: R/G = x/y offset (128 = none), B = 128, A = 255. */
  displacement: Uint8ClampedArray;
  /** RGBA: white with alpha = specular intensity. */
  specular: Uint8ClampedArray;
  /** Map size in pixels (downscaled for large panes). */
  width: number;
  height: number;
  /** feDisplacementMap `scale` in CSS px. */
  scale: number;
}

/** Largest offset a pane can produce, used to normalise the 8-bit map. */
function maxOffset(ctx: PaneContext) {
  const bezelShift = ctx.bezel * ctx.optics.effectScale;
  const lensShift = Math.max(ctx.shape.halfWidth, ctx.shape.halfHeight) * ctx.lens;
  return Math.max(1, bezelShift, lensShift);
}

/**
 * Bake the optics of one pane into a displacement map and a specular map,
 * for SVG `feDisplacementMap` and `feComposite`. Distances are in CSS px, so
 * corners stay circular at every aspect ratio.
 */
export function buildPaneMaps(
  shape: PaneShape,
  optics: GlassOptics = DEFAULT_OPTICS,
  maxMapSize = 256,
): PaneMaps {
  const ctx = paneContext(shape, optics);
  const k = Math.min(1, maxMapSize / Math.max(shape.width, shape.height, 1));
  const width = Math.max(2, Math.round(shape.width * k));
  const height = Math.max(2, Math.round(shape.height * k));
  const range = maxOffset(ctx);
  const displacement = new Uint8ClampedArray(width * height * 4);
  const specular = new Uint8ClampedArray(width * height * 4);

  for (let j = 0; j < height; j++) {
    const py = (j + 0.5) / k - ctx.shape.halfHeight;
    for (let i = 0; i < width; i++) {
      const px = (i + 0.5) / k - ctx.shape.halfWidth;
      const index = (j * width + i) * 4;
      const sample = samplePaneOptics(ctx, px, py);
      displacement[index] = 128 + ((sample?.dx ?? 0) / range) * 127;
      displacement[index + 1] = 128 + ((sample?.dy ?? 0) / range) * 127;
      displacement[index + 2] = 128;
      displacement[index + 3] = 255;
      specular[index] = specular[index + 1] = specular[index + 2] = 255;
      specular[index + 3] = (sample?.specular ?? 0) * 255;
    }
  }

  return { displacement, specular, width, height, scale: range * 2 };
}
