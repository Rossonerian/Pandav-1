// STUB(Divyansh Rai): placeholder until Divyansh Rai lands real impl
import type { KeyboardEvent, ReactNode } from "react";
import type { Point, Status } from "@/engine/types";
import { STATUS_LABEL } from "./StatusChip";

const MARK_CLASS: Record<Status, string> = {
  confirmed: "bg-confirmed-bg text-confirmed-fg",
  unclear: "bg-unclear-bg text-unclear-fg",
  missing: "bg-missing-bg text-missing-fg",
  on_hold: "bg-surface text-muted",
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
    <div className="whitespace-pre-wrap font-mono text-sm leading-relaxed text-ink">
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
      className={`rounded-sm px-0.5 transition-colors duration-200 ease-out motion-reduce:transition-none ${
        MARK_CLASS[point.status]
      } ${interactive ? "cursor-pointer" : ""} ${
        isFocused
          ? "ring-2 ring-accent focus:outline-none"
          : ""
      } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`}
    >
      {quote}
      <span className="sr-only"> ({point.id}, {STATUS_LABEL[point.status]})</span>
    </mark>
  );
}
