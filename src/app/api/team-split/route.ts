import { NextResponse } from "next/server";
import { getProvider } from "@/ai/provider";
import { TeamSplitRequestSchema, TeamSplitResponseSchema } from "@/ai/schemas";
import type { Point, Task, TeamMember } from "@/engine/types";
import { apiError, handleRouteError, withTimeout } from "../_shared";

export const dynamic = "force-dynamic";

const DEFAULT_TASK_HOURS = 4;

function validateTasks(
  tasks: Task[],
  points: Point[],
  team: TeamMember[]
): Task[] {
  const pointById = new Map(points.map((p) => [p.id, p]));
  const memberById = new Map(team.map((m) => [m.id, m]));
  const remainingHours = new Map(team.map((m) => [m.id, m.hoursPerWeek]));

  const verified: Task[] = [];

  for (const task of tasks) {
    const validPointIds = task.pointIds.filter((id) => pointById.has(id));
    if (validPointIds.length === 0) continue;

    const hasUnconfirmed = validPointIds.some(
      (id) => pointById.get(id)?.status !== "confirmed"
    );

    let ownerId =
      task.ownerId && memberById.has(task.ownerId) ? task.ownerId : null;
    let onHold = task.onHold || hasUnconfirmed || ownerId === null;
    let reason = task.reason;

    if (hasUnconfirmed) {
      onHold = true;
      reason = reason || "Blocked on unconfirmed requirement.";
    } else if (ownerId) {
      const avail = remainingHours.get(ownerId) ?? 0;
      if (avail < DEFAULT_TASK_HOURS) {
        ownerId = null;
        onHold = true;
        reason = "Assigned member has reached weekly hour capacity.";
      } else {
        remainingHours.set(ownerId, avail - DEFAULT_TASK_HOURS);
      }
    }

    verified.push({
      ...task,
      pointIds: validPointIds,
      ownerId,
      onHold,
      reason,
    });
  }

  return verified;
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("BAD_INPUT", "Invalid JSON body", 400);
  }

  const parsed = TeamSplitRequestSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("BAD_INPUT", "Invalid request payload", 400);
  }

  try {
    const provider = getProvider();
    const rawResult = await withTimeout(provider.teamSplit(parsed.data));

    const validated = TeamSplitResponseSchema.safeParse(rawResult);
    if (!validated.success) {
      return apiError("AI_INVALID", "Invalid AI response", 502);
    }

    const tasks = validateTasks(
      validated.data.tasks,
      parsed.data.points,
      parsed.data.team
    );

    return NextResponse.json({ tasks });
  } catch (err) {
    return handleRouteError(err);
  }
}
