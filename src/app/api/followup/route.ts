import { getProvider } from "@/ai/provider";
import { parseAndRunAiRoute } from "@/ai/routeHelper";
import {
  FollowupRequestSchema,
  FollowupResponseSchema,
} from "@/ai/schemas";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  return parseAndRunAiRoute(
    req,
    FollowupRequestSchema,
    FollowupResponseSchema,
    async (input) => {
      if (input.question.type === "follow_up") {
        return { followUp: null };
      }
      const provider = getProvider();
      return provider.followup(input);
    }
  );
}
