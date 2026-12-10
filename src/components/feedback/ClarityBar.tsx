"use client";

import { useCountUp } from "@/components/motion/useCountUp"

const TARGET_PERCENT = 80

export function ClarityBar({
  value,
  compact = false,
}: {
  value: number;
  compact?: boolean;
}) {
  const safe = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
  const percent = Math.round(safe * 100);
  // The number counts up (400ms); the bar width transitions with the same timing.
  const shown = useCountUp(percent, 400);

  return (
    <div className={`flex items-center gap-3 ${compact ? "min-w-0" : "w-full"}`}>
      <span className="shrink-0 font-sans text-sm font-medium tabular-nums text-foreground">
        Clarity {shown}%
      </span>
      {/* Plain progressbar: Base UI's Progress injects a visually hidden "x" text node. */}
      <div
        role="progressbar"
        aria-label="Clarity"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={`${percent}%`}
        className={`relative ${compact ? "w-24 shrink-0 max-sm:hidden" : "flex-1"}`}
      >
        <div
          className={`relative w-full overflow-hidden rounded-full bg-accent ${compact ? "h-2" : "h-3"}`}
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-[400ms] ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none"
            style={{ width: `${percent}%` }}
          />
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-[80%] w-0.5 bg-foreground/50"
          />
        </div>
      </div>
      <span className="hidden shrink-0 font-sans text-xs text-muted-foreground sm:inline">
        Target {TARGET_PERCENT}%
      </span>
    </div>
  );
}
