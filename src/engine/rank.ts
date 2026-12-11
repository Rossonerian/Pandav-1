import { PRIORITY_WEIGHT, shouldStopInterview } from "./clarity";
import type { Brief, Point, QuestionType } from "./types";

export type InterviewDecision =
  | { outcome: "continue"; pointId: string; score: number }
  | { outcome: "user_stopped" | "threshold_reached" | "awaiting_client" | "no_eligible_points" };

/** Score a point after its dependency links have been validated. */
export function scorePoint(p: Point): number {
  const weight = PRIORITY_WEIGHT[p.priority];
  const blockFactor = 1 + p.blocks.length;
  const vagueFactor = p.vagueWords.length > 0 ? 1.5 : 1;
  return weight * blockFactor * vagueFactor;
}

/** Predict intent for a tie before the provider phrases a question. */
export function inferQuestionType(p: Point): QuestionType {
  if (
    (p.priority === "nice" && p.status === "missing") ||
    p.kind === "out_of_scope" ||
    ((p.kind === "scope" || p.kind === "feature") &&
      /\b(optional|whether to include|keep or cut|nice[ -]to[ -]have)\b/i.test(p.text))
  ) {
    return "cut";
  }
  if (
    (p.kind === "style" || p.kind === "date" || p.kind === "budget") &&
    p.mode === "unset"
  ) {
    return "lock_or_flex";
  }
  return p.kind === "success" ? "done" : "pin_down";
}

/** Select the next builder point, including when a user chooses Keep refining. */
export function nextPoint(brief: Brief, skippedIds: readonly string[] = []): Point | null {
  const skipped = new Set(skippedIds);
  const pending = new Map<string, QuestionType>();
  for (const q of brief.questions) {
    if (q.askedTo === "me" && !q.answer?.trim()) pending.set(q.pointId, q.type);
  }

  let best: Point | null = null;
  let bestScore = -1;
  let bestIsClosed = false;
  for (const p of brief.points) {
    if (skipped.has(p.id) || (p.status !== "missing" && p.status !== "unclear")) continue;
    const score = scorePoint(p);
    const intent = pending.get(p.id) ?? inferQuestionType(p);
    const closed = intent === "cut" || intent === "lock_or_flex";
    // Exact ties retain input order, including non-sequential IDs after edits.
    if (score > bestScore || (score === bestScore && closed && !bestIsClosed)) {
      best = p;
      bestScore = score;
      bestIsClosed = closed;
    }
  }
  return best;
}

/** Explain whether to ask a question without using a cached clarity score. */
export function interviewDecision(
  brief: Brief,
  stopped = false,
  skippedIds: readonly string[] = []
): InterviewDecision {
  if (stopped) return { outcome: "user_stopped" };
  if (shouldStopInterview(brief)) return { outcome: "threshold_reached" };
  const point = nextPoint(brief, skippedIds);
  if (point) return { outcome: "continue", pointId: point.id, score: scorePoint(point) };
  const awaiting = brief.clientQuestions.length > 0 || brief.points.some(
    (p) => p.status === "on_hold"
  );
  return { outcome: awaiting ? "awaiting_client" : "no_eligible_points" };
}
