import { getProvider } from "@/ai/provider";
import { parseAndRunAiRoute } from "@/ai/routeHelper";
import {
  ExtractRequestSchema,
  ExtractResponseSchema,
  type ExtractResponse,
} from "@/ai/schemas";
import type { Brief, Point } from "@/engine/types";
import { verifyQuote } from "@/engine/verify";

export const dynamic = "force-dynamic";

function verifyPoints(request: string, points: Point[]): Point[] {
  const briefForVerification: Brief = {
    version: 1,
    request,
    intake: { who: "", action: "", byWhen: "" },
    points,
    questions: [],
    clientQuestions: [],
    team: [],
    tasks: [],
    clarity: 0,
    readback: { status: "draft", corrections: [] },
    createdAt: "",
    updatedAt: "",
  };

  return points.map((point) => {
    const quote = point.evidence?.quote ?? "";
    const isVerified = quote.length > 0 && verifyQuote(quote, briefForVerification);

    if (isVerified) {
      return point;
    }

    return {
      ...point,
      evidence: null,
      status: point.status === "confirmed" ? "unclear" : point.status,
    };
  });
}

export async function POST(req: Request) {
  return parseAndRunAiRoute(
    req,
    ExtractRequestSchema,
    ExtractResponseSchema,
    async (input): Promise<ExtractResponse> => {
      const provider = getProvider();
      const raw = await provider.extract(input);
      const verifiedPoints = verifyPoints(input.request, raw.points);
      const vagueWords = Array.from(
        new Set([
          ...raw.vagueWords,
          ...verifiedPoints.flatMap((p) => p.vagueWords),
        ])
      );

      return {
        points: verifiedPoints,
        vagueWords,
      };
    }
  );
}
