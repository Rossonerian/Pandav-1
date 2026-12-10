// STUB(Divyansh Raj): placeholder until Divyansh Raj lands real impl
import type { Brief, Point, Priority } from "./types";

export const PRIORITY_WEIGHT: Record<Priority, number> = {
  must: 3,
  should: 2,
  nice: 1,
};

export function computeClarity(points: Point[]): number {
  let totalWeight = 0;
  let confirmedWeight = 0;

  for (const p of points) {
    const w = PRIORITY_WEIGHT[p.priority];
    totalWeight += w;
    if (p.status === "confirmed") {
      confirmedWeight += w;
    }
  }

  if (totalWeight === 0) return 0;
  return confirmedWeight / totalWeight;
}

export function shouldStopInterview(brief: Brief): boolean {
  const clarity = computeClarity(brief.points);
  if (clarity < 0.8) return false;
  return !brief.points.some(
    (p) => p.priority === "must" && p.status === "unclear"
  );
}
