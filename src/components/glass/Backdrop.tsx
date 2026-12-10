"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

// AcidSquares needs colour strings, so the theme tokens are read from the
// document. The values below are only a fallback (dark theme) if a token is unreadable.
const FALLBACK = {
  color: "#14110F",
  accentColor: "#F2A93B",
  secondaryColor: "#27221E",
} as const;

type BackdropColors = { color: string; accentColor: string; secondaryColor: string };

function readColors(): BackdropColors {
  const style = getComputedStyle(document.documentElement);
  const read = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
  return {
    color: read("--background", FALLBACK.color),
    accentColor: read("--brand-amber", FALLBACK.accentColor),
    secondaryColor: read("--secondary", FALLBACK.secondaryColor),
  };
}

function useThemeColors(): BackdropColors | null {
  const [colors, setColors] = useState<BackdropColors | null>(null);
  useEffect(() => {
    const update = () => setColors(readColors());
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);
  return colors;
}

const AcidSquares = dynamic(() => import("@/components/AcidSquares"), {
  ssr: false,
  loading: () => null,
});

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

function useWebglSupport(): boolean {
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    const probe = document.createElement("canvas");
    setSupported(Boolean(probe.getContext("webgl2")));
  }, []);
  return supported;
}

export interface BackdropProps {
  /** 0 to 1. Scales the AcidSquares canvas opacity. */
  intensity?: number;
  className?: string;
  children?: ReactNode;
}

/**
 * Full-bleed animated backdrop behind children. The themed gradient is always
 * painted underneath, so it is the visible fallback while the WebGL chunk
 * loads, when WebGL2 is unavailable, and in SSR.
 */
export function Backdrop({ intensity = 1, className, children }: BackdropProps) {
  const reduced = useReducedMotion();
  const webgl = useWebglSupport();
  const colors = useThemeColors();
  const opacity = Math.min(1, Math.max(0, intensity));

  return (
    <div className={cn("relative isolate min-h-dvh overflow-hidden", className)}>
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(160deg,var(--background)_0%,var(--card)_100%)]"
      />
      {webgl && colors ? (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <AcidSquares
            color={colors.color}
            accentColor={colors.accentColor}
            secondaryColor={colors.secondaryColor}
            opacity={opacity}
            paused={reduced}
            speed={reduced ? 0 : 0.6}
            mouseInteraction={!reduced}
            pulseOnClick={!reduced}
            intro={!reduced}
          />
        </div>
      ) : null}
      {children}
    </div>
  );
}

export default Backdrop;
