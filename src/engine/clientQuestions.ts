import { scorePoint } from "./rank";
import type { Brief, Point, QuestionType } from "./types";
import { normalise } from "./verify";

const templates = new Map([
  ["deliverable", "What should we deliver?"],
  ["pages/screens", "Which pages or screens do you need?"],
  ["features", "Which features should we include?"],
  ["content owner", "Who will supply the content?"],
  ["deadline", "When do you need the work completed?"],
  ["budget", "What budget should we plan for?"],
  ["sign-off", "Who will approve the finished work?"],
  ["success criteria", "How will you know the work is complete?"],
]);

function fallback(point: Point): string {
  const text = point.text.trim().replace(/\s+/g, " ");
  return templates.get(normalise(text)) ??
    (text.endsWith("?") ? text : "Could you clarify “" + text + "”?");
}

/** Rank unresolved client requests, preserving all question records for later rounds. */
export function buildClientQuestions(brief: Brief): string[] {
  const pending = new Map<string, Map<QuestionType, string>>();
  for (const q of brief.questions) {
    if (q.askedTo !== "client" || q.answer?.trim() || !normalise(q.text)) continue;
    const intents = pending.get(q.pointId) ?? new Map<QuestionType, string>();
    if (!intents.has(q.type)) intents.set(q.type, q.text.trim().replace(/\s+/g, " "));
    pending.set(q.pointId, intents);
  }

  const ranked = brief.points.filter((p) =>
    p.status !== "confirmed" &&
    (p.status === "on_hold" || p.owner === "client" || pending.has(p.id))
  ).sort((a, b) => scorePoint(b) - scorePoint(a));

  const unique = new Map<string, string>();
  for (const point of ranked) {
    const questions = pending.get(point.id)?.values() ?? [fallback(point)];
    for (const text of questions) {
      const key = normalise(text);
      if (!unique.has(key)) unique.set(key, text);
      if (unique.size === 7) return [...unique.values()];
    }
  }
  return [...unique.values()];
}

export { buildClientQuestions as rankClientQuestions };
