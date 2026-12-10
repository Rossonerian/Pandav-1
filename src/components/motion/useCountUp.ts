"use client";

import { useEffect, useRef, useState } from "react";

const EASE = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Counts a number toward `target` over `duration` ms using requestAnimationFrame.
 * Starts at `target` (no animation on first paint) and jumps straight to the
 * value when the user prefers reduced motion.
 */
export function useCountUp(target: number, duration = 400): number {
  const [shown, setShown] = useState(target);
  const shownRef = useRef(target);

  useEffect(() => {
    if (shownRef.current === target) return;
    const reduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const from = shownRef.current;
    let frame = 0;
    let start: number | null = null;

    const commit = (value: number) => {
      shownRef.current = value;
      setShown(value);
    };

    if (reduced) {
      frame = requestAnimationFrame(() => commit(target));
      return () => cancelAnimationFrame(frame);
    }

    const tick = (now: number) => {
      if (start === null) start = now;
      const t = Math.min(1, (now - start) / duration);
      commit(t >= 1 ? target : Math.round(from + (target - from) * EASE(t)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return shown;
}
