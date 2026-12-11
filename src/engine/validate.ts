import type { Brief, Question } from "./types";
import { BriefSchema } from "./schemas";
import { computeClarity } from "./clarity";
import { buildClientQuestions } from "./clientQuestions";
import { validateTasks } from "./tasks";
import { verifyPoints } from "./verify";

/** Number of follow-ups under the most recent root for this point. */
export function followUpDepth(questions: Question[], pointId: string): number {
  let depth = 0;
  for (const q of questions) {
    if (q.pointId === pointId) depth = q.type === "follow_up" ? depth + 1 : 0;
  }
  return depth;
}

/** Rebuild derived fields, rejecting broken links and downgrading unsupported claims. */
export function validateBrief(value: unknown): Brief | null {
  const parsed = BriefSchema.safeParse(value);
  if (!parsed.success) return null;
  const brief = parsed.data;
  const ids = new Set(brief.points.map(p => p.id));
  const seen = new Set<string>();
  const chains = new Map<string, { answered: boolean; depth: number }>();
  for (const q of brief.questions) {
    if (!ids.has(q.pointId) || !q.id.trim() || seen.has(q.id) || !q.text.trim()) return null;
    seen.add(q.id);
    const prior = chains.get(q.pointId);
    const follow = q.type === "follow_up";
    if (follow && (!prior?.answered || prior.depth >= 2)) return null;
    chains.set(q.pointId, {
      answered: Boolean(q.answer?.trim()), depth: follow ? (prior?.depth ?? 0) + 1 : 0,
    });
  }
  if (brief.readback.corrections.some(c => !ids.has(c.pointId))) return null;
  const points = verifyPoints(brief.points, brief.request, brief.questions);
  const report = validateTasks(brief.tasks, points, brief.team);
  if (!report.validGraph || !report.validTeam || report.rejected.length) return null;
  const changed = points.some((p, i) =>
    p.status !== brief.points[i].status || Boolean(p.evidence) !== Boolean(brief.points[i].evidence));
  const readback = changed || brief.readback.corrections.length
    ? { ...brief.readback, status: "draft" as const } : brief.readback;
  const checked = { ...brief, points, readback, tasks: report.tasks, clarity: computeClarity(points) };
  return { ...checked, clientQuestions: buildClientQuestions(checked) };
}
