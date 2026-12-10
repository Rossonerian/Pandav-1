"use client";

import * as React from "react";
import {
  createGlassCompositor,
  type GlassCompositor,
} from "@/lib/glass-compositor";
import {
  canDrawBackdropSource,
  getGlassBackdropVersion,
  getGlassLiveBackdropSource,
} from "@/lib/glass-live-backdrop";
import { readGlassLook, type GlassLook } from "@/lib/glass-material";

/**
 * LiquidGlassLayer — WebGL2 refraction for elements marked as glass.
 *
 * Mount it once and set a backdrop with `setGlassLiveBackdropSource(canvas)`.
 * Every visible element that matches `selector` then refracts that backdrop
 * with the exact optics the CSS renderer (`GlassFilter`) approximates.
 *
 * - The material comes from each element's CSS custom properties (`--glass`,
 *   `--glass-frost`, `--glass-blur`, `--glass-refraction`, … — see
 *   `glass-material.ts`), the same ones the CSS renderer reads.
 * - One WebGL2 context for the page. The backdrop is uploaded and blurred
 *   once per frame; each pane costs one small draw and one copy.
 * - Frames are skipped when backdrop, layout, look and optics are unchanged.
 * - Glass nested inside a WebGL pane keeps its tint but not its own
 *   refraction, as one sheet of glass does not refract another.
 * - Without WebGL2 or a backdrop, panes keep their CSS glass.
 */

export type LiquidGlassLayerProps = {
  /** Elements to render as WebGL glass. */
  selector?: string;
  /** Upper bound of panes drawn at once (the first visible ones win). */
  maxPanes?: number;
  /** Turn off to fall back to CSS glass everywhere. */
  enabled?: boolean;
  /** Called when WebGL becomes available or unavailable. */
  onStatusChange?: (status: "webgl" | "fallback") => void;
};

const CANVAS_ATTR = "data-liquid-glass-canvas";
const ACTIVE_ATTR = "data-liquid-glass-active";

const LAYER_CSS = `
[${ACTIVE_ATTR}] {
  isolation: isolate;
  background: transparent !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
}
[${ACTIVE_ATTR}] .glass,
[${ACTIVE_ATTR}] [class*="backdrop-blur"] {
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
}
[${ACTIVE_ATTR}] > [${CANVAS_ATTR}] {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
  pointer-events: none;
  border-radius: inherit;
}
`;

type Pane = {
  element: HTMLElement;
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  radius: number;
  look: GlassLook;
  /** Fixed or sticky (header, toolbar): drawn last, on top of flow panes. */
  floating: boolean;
  restorePosition: string | null;
};

type Visible = { element: HTMLElement; rect: DOMRect };
type Placed = { pane: Pane; rect: DOMRect };

function isFloating(element: HTMLElement) {
  for (let node: HTMLElement | null = element; node; node = node.parentElement) {
    const position = getComputedStyle(node).position;
    if (position === "fixed" || position === "sticky") return true;
  }
  return false;
}

function isOnScreen(rect: DOMRect, vw: number, vh: number) {
  return (
    rect.width > 0 &&
    rect.height > 0 &&
    rect.bottom > 0 &&
    rect.right > 0 &&
    rect.top < vh &&
    rect.left < vw
  );
}

/** The per-page WebGL runtime behind <LiquidGlassLayer />. */
class GlassLayerRuntime {
  private compositor: GlassCompositor | null;
  private glCanvas: HTMLCanvasElement;
  private panes = new Map<HTMLElement, Pane>();
  private frameId = 0;
  private lastSignature = "";
  private lookVersion = 0;
  private observer: MutationObserver;

  constructor(
    private selector: string,
    private maxPanes: number,
    private onStatus: (status: "webgl" | "fallback") => void,
  ) {
    this.glCanvas = document.createElement("canvas");
    this.compositor = createGlassCompositor(this.glCanvas);
    this.observer = new MutationObserver(() => this.refreshLooks());
  }

  get available() {
    return this.compositor !== null;
  }

  start() {
    this.onStatus("webgl");
    this.observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style"],
    });
    this.glCanvas.addEventListener("webglcontextlost", this.onContextLost);
    this.glCanvas.addEventListener("webglcontextrestored", this.onContextRestored);
    this.frameId = requestAnimationFrame(this.frame);
  }

  stop() {
    cancelAnimationFrame(this.frameId);
    this.observer.disconnect();
    this.glCanvas.removeEventListener("webglcontextlost", this.onContextLost);
    this.glCanvas.removeEventListener("webglcontextrestored", this.onContextRestored);
    this.releaseAll();
    this.compositor?.dispose();
    this.compositor = null;
  }

  private refreshLooks() {
    this.lookVersion += 1;
    for (const pane of this.panes.values()) pane.look = readGlassLook(pane.element);
  }

  private onContextLost = (event: Event) => {
    event.preventDefault();
    cancelAnimationFrame(this.frameId);
    this.releaseAll();
    this.onStatus("fallback");
  };

  private onContextRestored = () => {
    this.compositor = createGlassCompositor(this.glCanvas);
    if (!this.compositor) return;
    this.onStatus("webgl");
    this.frameId = requestAnimationFrame(this.frame);
  };

  private release(pane: Pane) {
    pane.canvas.remove();
    pane.element.removeAttribute(ACTIVE_ATTR);
    if (pane.restorePosition !== null) pane.element.style.position = pane.restorePosition;
    this.panes.delete(pane.element);
  }

  private releaseAll() {
    for (const pane of [...this.panes.values()]) this.release(pane);
    this.lastSignature = "";
  }

  private acquire(element: HTMLElement): Pane | null {
    const existing = this.panes.get(element);
    if (existing) return existing;

    const canvas = document.createElement("canvas");
    canvas.setAttribute(CANVAS_ATTR, "");
    canvas.setAttribute("aria-hidden", "true");
    const context = canvas.getContext("2d");
    if (!context) return null;

    const style = getComputedStyle(element);
    const restorePosition = style.position === "static" ? element.style.position : null;
    if (restorePosition !== null) element.style.position = "relative";

    const pane: Pane = {
      element,
      canvas,
      context,
      radius: Math.max(0, (parseFloat(style.borderTopLeftRadius) || 0) - element.clientTop),
      look: readGlassLook(element),
      floating: isFloating(element),
      restorePosition,
    };
    element.setAttribute(ACTIVE_ATTR, "");
    element.prepend(canvas);
    this.panes.set(element, pane);
    return pane;
  }

  /** Visible, top-level glass elements in document order. */
  private collect(vw: number, vh: number) {
    const visible: Visible[] = [];
    for (const node of document.querySelectorAll(this.selector)) {
      if (!(node instanceof HTMLElement)) continue;
      if (node.parentElement?.closest(this.selector)) continue;
      const rect = node.getBoundingClientRect();
      if (!isOnScreen(rect, vw, vh)) continue;
      visible.push({ element: node, rect });
      if (visible.length >= this.maxPanes) break;
    }
    return visible;
  }

  private signature(visible: Visible[], viewport: string) {
    let signature = `${getGlassBackdropVersion()}|${this.lookVersion}|${viewport}`;
    if (getGlassLiveBackdropSource() instanceof HTMLVideoElement) {
      signature += `|${performance.now()}`;
    }
    for (const { element, rect } of visible) {
      signature += `|${rect.left},${rect.top},${rect.width},${rect.height}`;
      if (!this.panes.has(element)) signature += "+";
    }
    return signature;
  }

  private frame = () => {
    this.frameId = requestAnimationFrame(this.frame);
    const compositor = this.compositor;
    const source = getGlassLiveBackdropSource();
    if (!compositor) return;
    if (!source || !canDrawBackdropSource(source)) {
      if (this.panes.size > 0) this.releaseAll();
      return;
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const visible = this.collect(vw, vh);
    const keep = new Set(visible.map((entry) => entry.element));
    for (const pane of [...this.panes.values()]) {
      if (!keep.has(pane.element)) this.release(pane);
    }

    const signature = this.signature(visible, `${vw}x${vh}@${dpr}`);
    if (signature === this.lastSignature) return;
    this.lastSignature = signature;

    compositor.resize(Math.round(vw * dpr), Math.round(vh * dpr));
    compositor.prepare(source as TexImageSource);
    compositor.beginFrame();

    const placed: Placed[] = [];
    for (const { element, rect } of visible) {
      const pane = this.acquire(element);
      if (pane) placed.push({ pane, rect });
    }
    placed.sort((a, b) => Number(a.pane.floating) - Number(b.pane.floating));
    for (const entry of placed) this.draw(compositor, entry, dpr);
    for (const entry of placed) this.copy(entry, dpr);
  };

  /** Pane box in canvas pixels, inside the border edge where its canvas sits. */
  private box({ pane, rect }: Placed, dpr: number) {
    const { element } = pane;
    return {
      x: (rect.left + element.clientLeft) * dpr,
      y: (rect.top + element.clientTop) * dpr,
      w: Math.max(1, element.clientWidth * dpr),
      h: Math.max(1, element.clientHeight * dpr),
    };
  }

  private draw(compositor: GlassCompositor, entry: Placed, dpr: number) {
    const box = this.box(entry, dpr);
    compositor.setOptics(entry.pane.look.optics);
    const { look } = entry.pane;
    compositor.drawPane({ ...box, r: entry.pane.radius * dpr }, look, look.blur * dpr);
  }

  private copy(entry: Placed, dpr: number) {
    const { pane } = entry;
    const { x, y, w, h } = this.box(entry, dpr);
    const cw = Math.round(w);
    const ch = Math.round(h);
    if (pane.canvas.width !== cw || pane.canvas.height !== ch) {
      pane.canvas.width = cw;
      pane.canvas.height = ch;
    } else {
      pane.context.clearRect(0, 0, cw, ch);
    }
    pane.context.drawImage(this.glCanvas, x, y, w, h, 0, 0, cw, ch);
  }
}

export function LiquidGlassLayer({
  selector = "[data-liquid-glass]",
  maxPanes = 24,
  enabled = true,
  onStatusChange,
}: LiquidGlassLayerProps) {
  const statusRef = React.useRef(onStatusChange);

  React.useEffect(() => {
    statusRef.current = onStatusChange;
  }, [onStatusChange]);

  React.useEffect(() => {
    if (!enabled) return;
    const runtime = new GlassLayerRuntime(selector, maxPanes, (status) =>
      statusRef.current?.(status),
    );
    if (!runtime.available) {
      statusRef.current?.("fallback");
      return;
    }
    runtime.start();
    return () => runtime.stop();
  }, [enabled, selector, maxPanes]);

  if (!enabled) return null;
  return <style data-liquid-glass-layer>{LAYER_CSS}</style>;
}
