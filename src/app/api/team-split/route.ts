import { getProvider } from "@/ai/provider";
import { parseAndRunAiRoute } from "@/ai/routeHelper";
import {
  TeamSplitRequestSchema,
  TeamSplitResponseSchema,
  type TeamSplitResponse,
} from "@/ai/schemas";
import type { Point, Task, TeamMember } from "@/engine/types";

export const dynamic = "force-dynamic";

function validateTasks(
  tasks: Task[],
  points: Point[],
  team: TeamMember[]
): Task[] {
  const pointById = new Map(points.map((p) => [p.id, p]));
  const memberById = new Map(team.map((m) => [m.id, m]));

  const validated: Task[] = [];
  for (const task of tasks) {
    const validPointIds = task.pointIds.filter((id) => pointById.has(id));
    if (validPointIds.length === 0) {
      continue;
    }

    const hasUnclearPoint = validPointIds.some(
      (id) => pointById.get(id)?.status !== "confirmed"
    );

    const validOwnerId =
      task.ownerId && memberById.has(task.ownerId) ? task.ownerId : null;
    const owner = validOwnerId ? memberById.get(validOwnerId) : undefined;
    const zeroCapacity = owner ? owner.hoursPerWeek <= 0 : false;

    const onHold = task.onHold || hasUnclearPoint || zeroCapacity;
    let reason = task.reason;
    if (hasUnclearPoint && !task.onHold) {
      reason = "On hold because one or more linked points are not confirmed";
    } else if (zeroCapacity) {
      reason = "On hold because assigned team member has 0 hoursPerWeek";
    }

    validated.push({
      ...task,
      pointIds: validPointIds,
      ownerId: zeroCapacity ? null : validOwnerId,
      onHold,
      reason,
    });
  }

  return validated;
}

export async function POST(req: Request) {
  return parseAndRunAiRoute(
    req,
    TeamSplitRequestSchema,
    TeamSplitResponseSchema,
    async (input): Promise<TeamSplitResponse> => {
      const provider = getProvider();
      const raw = await provider.teamSplit(input);
      const tasks = validateTasks(raw.tasks, input.points, input.team);
      return { tasks };
    }
  );
}
