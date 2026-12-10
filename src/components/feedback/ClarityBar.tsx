// STUB(Divyansh Rai): placeholder until Divyansh Rai lands real impl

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
    <div className={`flex items-center gap-3 ${compact ? "min-w-[160px]" : "w-full"}`}>
      <span className="shrink-0 font-sans text-sm font-medium text-ink">
        Clarity {percent}%
      </span>
      <div
        role="progressbar"
        aria-label="Clarity"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className={`relative flex-1 overflow-hidden rounded-full bg-line ${compact ? "h-2" : "h-3"}`}
      >
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-300 ease-out motion-reduce:transition-none"
          style={{ width: `${percent}%` }}
        />
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-[80%] w-px bg-ink/60"
        />
      </div>
    </div>
  );
}
