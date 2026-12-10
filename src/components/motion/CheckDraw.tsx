import { cn } from "@/lib/utils";

/** Circle badge with a check mark that draws itself once (stroke-dashoffset). */
export function CheckDraw({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-14 items-center justify-center rounded-full bg-confirmed-bg text-confirmed-fg",
        className,
      )}
    >
      <svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M5 12.5l4.5 4.5L19 7.5"
          strokeDasharray="24"
          strokeDashoffset="24"
          className="animate-[check-draw_240ms_cubic-bezier(0.2,0.8,0.2,1)_120ms_forwards] motion-reduce:animate-none motion-reduce:[stroke-dashoffset:0]"
        />
      </svg>
    </span>
  );
}
