import { getProvider } from "@/ai/provider";
import { parseAndRunAiRoute } from "@/ai/routeHelper";
import {
  QuestionRequestSchema,
  QuestionResponseSchema,
} from "@/ai/schemas";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  return parseAndRunAiRoute(
    req,
    QuestionRequestSchema,
    QuestionResponseSchema,
    async (input) => {
      const provider = getProvider();
      return provider.question(input);
    }
  );
}
