import type { Brief, Point, Priority } from "./types";

/** The same weights drive clarity, interview order and client questions. */
export const PRIORITY_WEIGHT: Readonly<Record<Priority, number>> = Object.freeze({
  must: 3,
  should: 2,
  nice: 1,
});

/** Return the unrounded fraction of confirmed weight, counting every point. */
export function computeClarity(points: readonly Point[]): number {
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

/** Evaluate the automatic stop independently of user controls and task readiness. */
export function shouldStopInterview(source: Brief | readonly Point[]): boolean {
  const points = "points" in source ? source.points : source;
  return (
    computeClarity(points) >= 0.8 &&
    !points.some((p) => p.priority === "must" && p.status === "unclear")
  );
}
