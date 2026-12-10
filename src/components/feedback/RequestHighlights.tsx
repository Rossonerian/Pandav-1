// STUB(Divyansh Rai): placeholder until Divyansh Rai lands real impl
import type { KeyboardEvent, ReactNode } from "react";
import type { Point, Status } from "@/engine/types";
import { STATUS_LABEL } from "./StatusChip";

// Text is always text-foreground (>= 11:1 on every tint in both themes); status shows as a
// faint tint plus a 2px status-coloured underline (>= 4.8:1 against the tint).
// Evidence underline (decoration) and light background per status. Never colour alone:
// the status word is always shown in the hover/focus badge and in the sr-only text.
const MARK_CLASS: Record<Status, string> = {
  confirmed: "bg-[var(--confirmed-bg)] decoration-[var(--status-confirmed)]",
  unclear: "bg-[var(--unclear-bg)] decoration-[var(--status-unclear)]",
  missing: "bg-[var(--missing-bg)] decoration-[var(--status-missing)]",
  on_hold: "bg-card decoration-muted-foreground",
};

const BADGE_CLASS: Record<Status, string> = {
  confirmed: "border-confirmed-fg text-confirmed-fg bg-confirmed-bg",
  unclear: "border-unclear-fg text-unclear-fg bg-unclear-bg",
  missing: "border-missing-fg text-missing-fg bg-missing-bg",
  on_hold: "border-muted-foreground text-muted-foreground bg-card",
};

type Span = { start: number; end: number; point: Point };

export function RequestHighlights({
  request,
  points,
  focusPointId,
  onSelect,
}: {
  request: string;
  points: Point[];
  focusPointId?: string | null;
  onSelect?: (pointId: string) => void;
}) {
  // Only request-sourced evidence can be highlighted; first occurrence wins; overlaps are skipped.
  const candidates: Span[] = [];
  for (const point of points) {
    const quote = point.evidence?.source === "request" ? point.evidence.quote : "";
    if (!quote) continue;
    const start = request.indexOf(quote);
    if (start === -1) continue;
    candidates.push({ start, end: start + quote.length, point });
  }
  candidates.sort((a, b) => a.start - b.start);

  const spans: Span[] = [];
  let cursor = 0;
  for (const span of candidates) {
    if (span.start < cursor) continue;
    spans.push(span);
    cursor = span.end;
  }

  const nodes: ReactNode[] = [];
  let pos = 0;
  for (const span of spans) {
    if (span.start > pos) nodes.push(request.slice(pos, span.start));
    nodes.push(renderMark(span, focusPointId, onSelect));
    pos = span.end;
  }
  if (pos < request.length) nodes.push(request.slice(pos));

  return (
    <div className="whitespace-pre-wrap font-sans text-base leading-[26px] text-foreground">
      {nodes}
    </div>
  );
}

function renderMark(
  { start, end, point }: Span,
  focusPointId: string | null | undefined,
  onSelect: ((pointId: string) => void) | undefined
) {
  const quote = point.evidence?.quote ?? "";
  const isFocused = focusPointId === point.id;
  const interactive = Boolean(onSelect);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect?.(point.id);
    }
  };

  return (
    <mark
      key={`${point.id}-${start}-${end}`}
      data-point-id={point.id}
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      onClick={interactive ? () => onSelect?.(point.id) : undefined}
      onKeyDown={interactive ? onKeyDown : undefined}
      className={`group relative rounded-sm px-0.5 text-foreground underline decoration-2 underline-offset-4 transition-colors duration-200 ease-out motion-reduce:transition-none ${
        MARK_CLASS[point.status]
      } ${interactive ? "cursor-pointer" : ""} ${
        isFocused ? "bg-primary text-primary-foreground" : ""
      } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background`}
    >
      {quote}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-full left-0 mt-1 z-10 hidden items-center gap-1 whitespace-nowrap rounded-full border-[1.5px] px-2 py-0.5 font-sans text-xs font-medium group-hover:inline-flex group-focus-visible:inline-flex ${
          BADGE_CLASS[point.status]
        }`}
      >
        {point.id} · {STATUS_LABEL[point.status]}
      </span>
      <span className="sr-only"> ({point.id}, {STATUS_LABEL[point.status]})</span>
    </mark>
  );
}
