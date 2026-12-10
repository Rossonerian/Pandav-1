import {
  DEFAULT_OPTICS,
  SURFACES,
  type GlassOptics,
  type GlassSurface,
} from "./glass-optics";

/**
 * The glass material, shared by every renderer, lives entirely in CSS custom
 * properties. Themes, dark mode and per-element overrides just work, and a
 * whole material can be copied as one CSS block.
 *
 * | Property            | Meaning                                   |
 * | ------------------- | ----------------------------------------- |
 * | `--glass`           | Tint colour (theme token, card over transparent) |
 * | `--glass-tint`      | 0–1 tint amount                            |
 * | `--glass-frost`     | 0–1 share of the blurred backdrop          |
 * | `--glass-blur`      | Gaussian blur radius (px)                  |
 * | `--glass-saturate`  | Backdrop saturation                        |
 * | `--glass-refraction`| Refractive index (1.5 = glass)             |
 * | `--glass-depth`     | Glass thickness (bends more when higher)   |
 * | `--glass-bezel`     | Bezel width, fraction of the shorter side  |
 * | `--glass-light`     | Light angle in degrees                     |
 * | `--glass-surface`   | squircle, circle, concave or lip           |
 */

export interface GlassLook {
  /** Tint as straight (not premultiplied) RGBA, 0–1. */
  tint: [number, number, number, number];
  /** Share of the blurred backdrop, 0 (sharp) to 1 (fully frosted). */
  frost: number;
  /** Gaussian blur radius in CSS px. */
  blur: number;
  saturate: number;
  optics: GlassOptics;
}

export const DEFAULT_LOOK: GlassLook = {
  tint: [0, 0, 0, 0.45],
  frost: 0.4,
  blur: 4,
  saturate: 1.5,
  optics: DEFAULT_OPTICS,
};

let colorContext: CanvasRenderingContext2D | null | undefined;
let probe: HTMLElement | null = null;
const colorCache = new Map<string, GlassLook["tint"]>();

/** Resolve var(), calc() and color-mix() to a plain computed colour. */
function resolveColor(value: string) {
  if (!probe) {
    probe = document.createElement("span");
    probe.setAttribute("aria-hidden", "true");
    probe.style.display = "none";
    document.body.append(probe);
  }
  probe.style.color = "";
  probe.style.color = value;
  return getComputedStyle(probe).color;
}

/** Any CSS colour → straight RGBA, using the browser's own parser. */
export function parseCssColor(value: string): GlassLook["tint"] | null {
  const key = value.trim();
  if (!key) return null;
  const cached = colorCache.get(key);
  if (cached) return cached;

  if (colorContext === undefined) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    colorContext = canvas.getContext("2d", { willReadFrequently: true });
  }
  if (!colorContext) return null;

  colorContext.clearRect(0, 0, 1, 1);
  colorContext.fillStyle = "#000";
  colorContext.fillStyle = resolveColor(key);
  colorContext.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = colorContext.getImageData(0, 0, 1, 1).data;
  const tint: GlassLook["tint"] = [r / 255, g / 255, b / 255, a / 255];
  colorCache.set(key, tint);
  return tint;
}

function readNumber(style: CSSStyleDeclaration, name: string, fallback: number) {
  const value = parseFloat(style.getPropertyValue(name));
  return Number.isFinite(value) ? value : fallback;
}

function readSurface(style: CSSStyleDeclaration): GlassSurface {
  const value = style.getPropertyValue("--glass-surface").trim();
  return value in SURFACES ? (value as GlassSurface) : DEFAULT_OPTICS.surface;
}

function readOptics(style: CSSStyleDeclaration): GlassOptics {
  const d = DEFAULT_OPTICS;
  return {
    refractionIndex: Math.max(1, readNumber(style, "--glass-refraction", d.refractionIndex)),
    thickness: Math.max(0, readNumber(style, "--glass-depth", d.thickness)),
    bezelWidth: Math.min(0.5, Math.max(0.01, readNumber(style, "--glass-bezel", d.bezelWidth))),
    lightAngle: readNumber(style, "--glass-light", d.lightAngle),
    effectScale: d.effectScale,
    surface: readSurface(style),
  };
}

/** Stable string for an optics value (cache keys, change detection). */
export function opticsKey(optics: GlassOptics) {
  return `${optics.surface}:${optics.refractionIndex}:${optics.thickness}:${optics.bezelWidth}:${optics.lightAngle}:${optics.effectScale}`;
}

/** Read an element's glass look from its computed custom properties. */
export function readGlassLook(element: Element): GlassLook {
  const style = getComputedStyle(element);
  return {
    optics: readOptics(style),
    tint: parseCssColor(style.getPropertyValue("--glass")) ?? DEFAULT_LOOK.tint,
    frost: Math.min(1, Math.max(0, readNumber(style, "--glass-frost", DEFAULT_LOOK.frost))),
    blur: Math.max(0, readNumber(style, "--glass-blur", DEFAULT_LOOK.blur)),
    saturate: readNumber(style, "--glass-saturate", DEFAULT_LOOK.saturate),
  };
}
