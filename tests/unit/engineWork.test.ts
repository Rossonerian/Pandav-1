import { describe, expect, it } from "vitest";
import type { Brief, Point, Task } from "@/engine/types";
import { checkCapacity, eligibleWork, isWork, unblockedPoints, validateTasks } from "@/engine/tasks";
import { inspect } from "@/engine/decisions";
import { createEmptyBrief } from "@/engine/createEmptyBrief";

const at = "2026-12-11T00:00:00Z";
const team = [{ id: "M1", name: "Maya", skills: [], hoursPerWeek: 20 }];
const task = (id: string, ...pointIds: string[]): Task => ({
  id, pointIds, title: "Gallery", ownerId: "M1", onHold: false, reason: "",
});
const point = (id: string, fields: Partial<Point> = {}): Point => ({
  id, text: id, kind: "feature", priority: "must", mode: "lock", status: "confirmed",
  owner: "me", evidence: { source: "request", quote: id },
  vagueWords: [], blocks: [], editedByUser: false, ...fields,
});
const make = (): Brief => ({
  ...createEmptyBrief("  P2 P3 P4 P5  ", { who: "Baker" }, at),
  points: [
    point("P1", { status: "missing", kind: "owner", evidence: null, blocks: ["P2"] }),
    point("P2", { blocks: ["P3"] }), point("P3"), point("P4"), point("P5"),
  ],
  team, tasks: [task("T1", "P3", "P4")], readback: { status: "approved", corrections: [] },
});

describe("brief decisions", () => {
  it("can stop at 80% while dependent work stays held and only independent work can ship", () => {
    const input = make();
    const before = structuredClone(input);
    expect(input.request).toBe("  P2 P3 P4 P5  ");
    expect(input.intake).toEqual({ who: "Baker", action: "", byWhen: "" });
    expect(inspect(input)).toMatchObject({
      clarity: 0.8, interview: { outcome: "threshold_reached" },
      prompt: { allowed: true, pointIds: ["P4", "P5"] },
      heldTasks: [{ taskId: "T1", blockedBy: ["P1"] }],
    });
    expect(input).toEqual(before);
    input.points[0].status = "unclear";
    expect(inspect(input).interview.outcome).toBe("continue");
    expect(inspect(input, { stopped: true }).interview.outcome).toBe("user_stopped");
    input.readback.status = "draft";
    expect(inspect(input).prompt.allowed).toBe(false);
    input.request = "unrelated";
    expect(inspect(input).clarity).toBe(0);
  });

  it("separates supporting facts, unset decisions, exclusions and eligible work", () => {
    const ps = [point("A", {kind:"date"}), point("B", {kind:"out_of_scope"}),
      point("C", {mode:"unset"}), point("D", {mode:"flex"})];
    expect(isWork(ps[0])).toBe(false);
    expect(unblockedPoints(ps).map(p => p.id)).toEqual(["A", "D"]);
    expect(eligibleWork(ps)).toEqual([ps[3]]);
    const report = validateTasks([task("T1","A","D"), task("T2","B","D"),
      task("T3","C"), task("T4","A")], ps, team);
    expect(report.tasks.map(t => t.id)).toEqual(["T1","T3"]);
    expect(report.tasks[1].onHold).toBe(true);
    expect(report.rejected).toHaveLength(2);
  });

  it("rejects malformed tasks without losing valid proposals and preserves human holds", () => {
    const manual = { ...task("T1","A"), onHold: true, reason: "Waiting for images", ownerId: null };
    const report = validateTasks([manual, task("T2"), task("T3","A","Z"),
      task("T4","A","A"), task("T5","A"), task("T5","A"),
      {...task("T6","A"),ownerId:"unknown"}], [point("A")], team);
    expect(report.tasks).toEqual([manual]);
    expect(report.rejected).toHaveLength(6);
    expect(report.unassigned).toEqual(["T1"]);
  });

  it.each([["A"], ["B","B"], ["missing"], ["B"]])("denies invalid prerequisite links %s", (...blocks) => {
    const ps = [point("A",{blocks}),point("B",{blocks:["A"]})];
    expect(eligibleWork(ps)).toEqual([]);
    expect(validateTasks([task("T1","B")], ps, team).validGraph).toBe(false);
  });

  it("counts known loads, missing hours and proven overflow separately from held tasks", () => {
    const tasks = [task("T1","A"),task("T2","A"),task("T3","A"),{...task("T4","A"),onHold:true}];
    const hours = new Map([["T1",12],["T2",16]]);
    expect(checkCapacity(tasks, team, hours)[0]).toMatchObject({
      knownHours: 28, overBy: 8, missing: ["T3"], status: "overflow",
    });
    hours.delete("T2");
    expect(checkCapacity(tasks, team, hours)[0]).toMatchObject({knownHours:12,status:"unverified"});
    hours.set("T2",8);
    hours.set("T3",0);
    expect(checkCapacity(tasks, team, hours)[0].status).toBe("within");
  });
});
