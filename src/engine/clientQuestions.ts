// STUB(Divyansh Raj): placeholder until Divyansh Raj lands real impl
import { scorePoint } from "./rank";
import type { Brief, Point } from "./types";
import { normalise } from "./verify";

export function buildClientQuestions(brief: Brief): string[] {
  const pointMap = new Map<string, Point>();
  for (const p of brief.points) {
    pointMap.set(p.id, p);
  }

  const unansweredClient = brief.questions.filter(
    (q) => q.askedTo === "client" && !q.answer
  );

  const scored = unansweredClient.map((q) => {
    const pt = pointMap.get(q.pointId);
    return {
      text: q.text,
      score: pt ? scorePoint(pt) : 0,
    };
  });

  scored.sort((a, b) => b.score - a.score);

  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of scored) {
    const key = normalise(item.text);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(item.text);
    if (result.length >= 7) break;
  }

  return result;
}
