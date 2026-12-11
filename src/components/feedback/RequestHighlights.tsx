import type { ReactNode } from "react";
import type { Point } from "@/engine/types";
import { HighlightSpan } from "./HighlightSpan";

type Span = { start: number; end: number; point: Point };

/**
 * Renders the verbatim client request with interactive status-coloured HighlightSpans
 * mapped from each point's request-sourced evidence quote.
 */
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
  const lowerRequest = request.toLowerCase();

  for (const point of points) {
    const quote = point.evidence?.source === "request" ? point.evidence.quote : "";
    if (!quote) continue;
    let start = request.indexOf(quote);
    if (start === -1) {
      start = lowerRequest.indexOf(quote.toLowerCase());
    }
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
    const matchedText = request.slice(span.start, span.end);
    nodes.push(
      <HighlightSpan
        key={`${span.point.id}-${span.start}-${span.end}`}
        pointId={span.point.id}
        status={span.point.status}
        quote={matchedText}
        focused={focusPointId === span.point.id}
        onSelect={onSelect}
      />
    );
    pos = span.end;
  }
  if (pos < request.length) nodes.push(request.slice(pos));

  return (
    <div className="whitespace-pre-wrap font-sans text-base leading-[26px] text-foreground">
      {nodes}
    </div>
  );
}
