import type { Brief } from "./types";
import { validateBrief } from "./validate";
import { interviewDecision } from "./rank";
import { checkCapacity, eligibleWork, validateTasks } from "./tasks";
import { promptDecision } from "./exports";

type Options = { stopped?: boolean; skippedIds?: string[]; estimates?: ReadonlyMap<string, number> };

/** Derive interview, work and handoff decisions from the same rechecked snapshot. */
export function inspect(input: Brief, options: Options = {}) {
  const brief = validateBrief(input);
  if (!brief) {
    return {
      ok: false, code: "INVALID_BRIEF", interview: { outcome: "no_eligible_points" },
      prompt: { allowed: false, pointIds: [] }, clarity: 0,
    } as const;
  }
  const report = validateTasks(brief.tasks, brief.points, brief.team);
  return {
    ok: true, clarity: brief.clarity,
    interview: interviewDecision(brief, options.stopped, options.skippedIds),
    prompt: promptDecision(brief),
    eligiblePointIds: eligibleWork(brief.points).map(p => p.id),
    heldTasks: report.heldTasks, unassigned: report.unassigned,
    loads: checkCapacity(report.tasks, brief.team, options.estimates),
  } as const;
}
