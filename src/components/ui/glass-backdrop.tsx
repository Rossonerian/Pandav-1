"use client";

import * as React from "react";
import {
  clearGlassLiveBackdrop,
  getGlassLiveBackdropSource,
  notifyGlassBackdropChanged,
  setGlassLiveBackdropSource,
} from "@/lib/glass-live-backdrop";
import {
  drawGlassPageBackground,
  type GlassBackgroundPreset,
} from "@/lib/glass-backdrop-scenes";

/** Frame used when animation is off, so the still image is still colourful. */
const STATIC_FRAME_MS = 6200;
const AURORA_FRAME_MS = 1000 / 30;

function usePrefersReducedMotion() {
  return React.useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia("(prefers-reduced-motion: reduce)");
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

/**
 * Fixed, full-viewport animated backdrop for the demo page.
 *
 * The WebGL glass samples the visible canvas directly.
 */
export function GlassBackdrop({
  preset = "bands",
}: {
  preset?: GlassBackgroundPreset;
}) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext("2d", { alpha: false });
    if (!context) return;

    let frameId = 0;
    let lastAuroraFrame = -1;
    const root = document.documentElement;
    const backdrop = { width: 0, height: 0, timeMs: 0, isDark: false, preset };

    const paint = (time: number) => {
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const isDark = root.classList.contains("dark");
      const needsRefresh =
        backdrop.width !== viewportWidth ||
        backdrop.height !== viewportHeight ||
        backdrop.isDark !== isDark;
      // Tolerate small timestamp jitter at the sampling boundary.
      const auroraFrame = Math.floor((time + 1) / AURORA_FRAME_MS);
      const sameAuroraFrame = preset === "aurora" && lastAuroraFrame === auroraFrame;
      if (!needsRefresh && (reducedMotion || sameAuroraFrame)) return;
      lastAuroraFrame = auroraFrame;

      // CSS-pixel resolution limits the cost of painting and uploading the texture.
      if (canvas.width !== viewportWidth) canvas.width = viewportWidth;
      if (canvas.height !== viewportHeight) canvas.height = viewportHeight;

      backdrop.width = viewportWidth;
      backdrop.height = viewportHeight;
      backdrop.timeMs = time;
      backdrop.isDark = isDark;
      drawGlassPageBackground(context, backdrop);
      notifyGlassBackdropChanged();
    };

    const loop = (time: number) => {
      paint(time);
      frameId = requestAnimationFrame(loop);
    };

    const paintStatic = () => {
      cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(() => paint(STATIC_FRAME_MS));
    };

    setGlassLiveBackdropSource(canvas);

    let themeObserver: MutationObserver | null = null;
    if (reducedMotion) {
      paintStatic();
      window.addEventListener("resize", paintStatic);
      themeObserver = new MutationObserver(paintStatic);
      themeObserver.observe(root, {
        attributes: true,
        attributeFilter: ["class"],
      });
    } else {
      frameId = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("resize", paintStatic);
      themeObserver?.disconnect();
      if (getGlassLiveBackdropSource() === canvas) {
        clearGlassLiveBackdrop();
      }
    };
  }, [preset, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      data-glass-backdrop
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 h-full w-full"
    />
  );
}
