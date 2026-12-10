// STUB(Divyansh Raj): placeholder until Divyansh Raj lands real impl
import { PRIORITY_WEIGHT } from "./clarity";
import type { Brief, Point } from "./types";

export function scorePoint(p: Point): number {
  const weight = PRIORITY_WEIGHT[p.priority];
  const blockFactor = 1 + p.blocks.length;
  const vagueFactor = p.vagueWords.length > 0 ? 1.5 : 1;
  return weight * blockFactor * vagueFactor;
}

function isYesNoSuggested(p: Point): boolean {
  if (p.priority === "nice") return true;
  if (
    (p.kind === "style" || p.kind === "date" || p.kind === "budget") &&
    p.mode === "unset"
  ) {
    return true;
  }
  return false;
}

export function nextPoint(brief: Brief, skippedIds?: string[]): Point | null {
  const skipped = new Set(skippedIds ?? []);
  const candidates = brief.points.filter(
    (p) =>
      (p.status === "unclear" || p.status === "missing") &&
      !skipped.has(p.id)
  );

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    const scoreDiff = scorePoint(b) - scorePoint(a);
    if (scoreDiff !== 0) return scoreDiff;

    const aYesNo = isYesNoSuggested(a) ? 1 : 0;
    const bYesNo = isYesNoSuggested(b) ? 1 : 0;
    if (bYesNo !== aYesNo) return bYesNo - aYesNo;

    return a.id.localeCompare(b.id);
  });

  return candidates[0];
}
