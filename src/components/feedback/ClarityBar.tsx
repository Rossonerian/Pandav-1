// STUB(Divyansh Rai): placeholder until Divyansh Rai lands real impl
import { Progress as ProgressPrimitive } from "@base-ui/react/progress"
import { ProgressIndicator, ProgressTrack } from "@/components/ui/progress"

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

  return (
    <div className={`flex items-center gap-3 ${compact ? "min-w-0" : "w-full"}`}>
      <span className="shrink-0 font-sans text-sm font-medium text-foreground">
        Clarity {percent}%
      </span>
      <ProgressPrimitive.Root
        value={percent}
        aria-label="Clarity"
        className={`relative ${compact ? "w-24 shrink-0 max-sm:hidden" : "flex-1"}`}
      >
        <ProgressTrack className={`${compact ? "h-2" : "h-3"} border border-foreground bg-accent`}>
          <ProgressIndicator className="h-full bg-foreground transition-[width] duration-250 ease-out motion-reduce:transition-none" />
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-[80%] w-1 bg-background ring-1 ring-foreground"
          />
        </ProgressTrack>
      </ProgressPrimitive.Root>
      <span className="hidden shrink-0 font-sans text-xs text-muted-foreground sm:inline">
        Target {TARGET_PERCENT}%
      </span>
    </div>
  );
}
