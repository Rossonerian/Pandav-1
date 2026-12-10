"use client";

import { GlassPanel } from "@/components/glass";
import { Progress } from "@/components/ui/progress";

export function ClarityCard() {
  return (
    <GlassPanel className="w-full max-w-xs p-6">
      <p className="font-sub text-sm uppercase tracking-[.08em] text-primary">Clarity</p>
      <p className="mt-2 font-display text-5xl leading-none text-foreground" aria-hidden="true">
        36% → 84%
      </p>
      <Progress value={84} aria-label="Clarity after interview" className="mt-5">
        <span className="sr-only">Clarity after interview: 84%</span>
      </Progress>
      <p className="mt-3 text-sm text-foreground">Ready to hand off at 80%</p>
    </GlassPanel>
  );
}

export default ClarityCard;
