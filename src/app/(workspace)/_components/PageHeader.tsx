import type { ReactNode } from "react";

/** Consistent workspace page header: eyebrow, h1, one-line purpose, primary action on the right. */
export function PageHeader({
  step,
  title,
  description,
  action,
}: {
  step: number;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="font-sub text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Step {step} of 4
        </p>
        <h1 className="mt-1 font-display text-[32px] font-bold leading-10 text-foreground">
          {title}
        </h1>
        <p className="mt-1 font-sans text-base text-muted-foreground">{description}</p>
      </div>
      {action ? <div className="flex shrink-0 flex-wrap gap-3">{action}</div> : null}
    </header>
  );
}
