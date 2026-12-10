"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type LiquidGlassType from "liquid-glass-react";
import { cn } from "@/lib/utils";

type LiquidGlassComponent = typeof LiquidGlassType;

export interface GlassPanelProps {
  as?: "section" | "div";
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  displacementScale?: number;
  blurAmount?: number;
  saturation?: number;
  aberrationIntensity?: number;
  /** 0 = no stretch (default). Higher values add the liquid elastic feel. */
  elasticity?: number;
}

// Shown on SSR, before the liquid-glass chunk loads, and as the layout
// placeholder so nothing jumps when the real surface mounts.
const FALLBACK =
  "rounded-[24px] border border-border bg-[var(--glass)] shadow-[var(--glass-shadow)] [backdrop-filter:blur(14px)_saturate(1.4)] [-webkit-backdrop-filter:blur(14px)_saturate(1.4)]";

function useLiquidGlass(): LiquidGlassComponent | null {
  const [component, setComponent] = useState<LiquidGlassComponent | null>(null);
  useEffect(() => {
    let alive = true;
    import("liquid-glass-react").then((mod) => {
      if (alive) setComponent(() => mod.default);
    });
    return () => {
      alive = false;
    };
  }, []);
  return component;
}

/**
 * Tracks the padding-box size of the wrapper element.
 * liquid-glass-react always applies `translate(-50%, -50%)` to its own box and
 * is designed for `top/left: 50%` placement, so the glass layer is sized to the
 * wrapper and centred on it; the two offsets then cancel out exactly.
 */
function useElementSize(el: HTMLElement | null): { width: number; height: number } {
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    if (!el) return;
    const update = () => {
      const width = el.clientWidth;
      const height = el.clientHeight;
      setSize((prev) =>
        prev.width === width && prev.height === height ? prev : { width, height },
      );
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [el]);
  return size;
}

export function GlassPanel({
  as = "div",
  className,
  style,
  children,
  displacementScale,
  blurAmount,
  saturation,
  aberrationIntensity,
  elasticity = 0,
}: GlassPanelProps) {
  const LiquidGlass = useLiquidGlass();
  const [wrapper, setWrapper] = useState<HTMLElement | null>(null);
  const size = useElementSize(wrapper);
  const glassReady = LiquidGlass !== null && size.width > 0 && size.height > 0;

  // Children stay in normal flow inside the wrapper, so layout keeps its size.
  // The glass is a purely visual, non-interactive layer behind them (z-index -10
  // inside the wrapper's stacking context created by `isolate`).
  // The inner `.glass` surface is a flex item (container is `flex`) that is
  // stretched to the height, and its horizontal padding fills the width.
  const layer =
    LiquidGlass && glassReady ? (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <LiquidGlass
          // Remount on resize so liquid-glass re-measures its filter size.
          key={`${size.width}x${size.height}`}
          cornerRadius={24}
          displacementScale={displacementScale}
          blurAmount={blurAmount}
          saturation={saturation}
          aberrationIntensity={aberrationIntensity}
          elasticity={elasticity}
          className="flex"
          padding={`0px ${size.width / 2}px`}
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            width: size.width,
            height: size.height,
            pointerEvents: "none",
          }}
        >
          {null}
        </LiquidGlass>
      </div>
    ) : null;

  const classes = cn("relative isolate", glassReady ? "" : FALLBACK, className);

  return as === "section" ? (
    <section ref={setWrapper} className={classes} style={style}>
      {layer}
      {children}
    </section>
  ) : (
    <div ref={setWrapper} className={classes} style={style}>
      {layer}
      {children}
    </div>
  );
}

export default GlassPanel;
