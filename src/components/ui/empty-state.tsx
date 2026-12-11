import type { ReactNode } from "react";
import { Inbox } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/**
 * Consistent empty state card with optional icon and primary/secondary actions.
 */
export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
}: {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <Card
      className={cn(
        "flex flex-col items-start gap-4 rounded-xl border border-border bg-card p-6",
        className
      )}
    >
      <div className="inline-flex size-11 items-center justify-center rounded-xl bg-secondary text-foreground">
        {icon ?? <Inbox aria-hidden="true" className="size-5" />}
      </div>
      <div className="space-y-1.5">
        <h2 className="font-sub text-lg font-semibold text-foreground">{title}</h2>
        <p className="font-sans text-base leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
      {action ? <div className="flex flex-wrap items-center gap-3">{action}</div> : null}
    </Card>
  );
}
