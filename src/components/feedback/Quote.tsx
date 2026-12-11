import type { Evidence } from "@/engine/types";
import { cn } from "@/lib/utils";

const SOURCE_LABEL: Record<Evidence["source"], string> = {
  request: "From request",
  answer: "From interview",
  client: "From client",
};

/**
 * Displays verbatim quoted text strictly in JetBrains Mono (`font-mono`),
 * paired with a plain-sans source label.
 */
export function Quote({
  quote,
  source,
  className,
}: {
  quote: string;
  source?: Evidence["source"];
  className?: string;
}) {
  return (
    <figure className={cn("space-y-1.5", className)}>
      {source ? (
        <figcaption className="font-sans text-xs font-medium text-muted-foreground">
          {SOURCE_LABEL[source]}
        </figcaption>
      ) : null}
      <blockquote className="border-l-2 border-foreground bg-elevated/60 px-3 py-2 font-mono text-sm leading-relaxed text-foreground rounded-r-md">
        &ldquo;{quote}&rdquo;
      </blockquote>
    </figure>
  );
}
