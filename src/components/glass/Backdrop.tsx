"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

// Luna palette fed into AcidSquares' own props.
const LUNA = {
  color: "#011C40",
  accentColor: "#A7EBF2",
  secondaryColor: "#26658C",
} as const;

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
 * Full-bleed animated backdrop behind children. The navy gradient is always
 * painted underneath, so it is the visible fallback while the WebGL chunk
 * loads, when WebGL2 is unavailable, and in SSR.
 */
export function Backdrop({ intensity = 1, className, children }: BackdropProps) {
  const reduced = useReducedMotion();
  const webgl = useWebglSupport();
  const opacity = Math.min(1, Math.max(0, intensity));

  return (
    <div className={cn("relative isolate min-h-dvh overflow-hidden", className)}>
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(160deg,#011C40_0%,#023859_100%)]"
      />
      {webgl ? (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <AcidSquares
            color={LUNA.color}
            accentColor={LUNA.accentColor}
            secondaryColor={LUNA.secondaryColor}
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
