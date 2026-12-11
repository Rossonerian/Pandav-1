import { NextResponse } from "next/server";
import { getProvider } from "@/ai/provider";
import { ExtractRequestSchema, ExtractResponseSchema } from "@/ai/schemas";
import type { Brief, Point } from "@/engine/types";
import { verifyQuote } from "@/engine/verify";
import { apiError, handleRouteError, withTimeout } from "../_shared";

export const dynamic = "force-dynamic";

function verifyExtractedPoints(points: Point[], request: string): Point[] {
  const syntheticBrief: Brief = {
    version: 1,
    request,
    intake: { who: "", action: "", byWhen: "" },
    points: [],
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
    const hasValidQuote = quote.length > 0 && verifyQuote(quote, syntheticBrief);

    if (!hasValidQuote) {
      return {
        ...point,
        evidence: null,
        status: point.status === "confirmed" ? "unclear" : point.status,
      };
    }

    return point;
  });
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("BAD_INPUT", "Invalid JSON body", 400);
  }

  const parsed = ExtractRequestSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("BAD_INPUT", "Invalid request payload", 400);
  }

  try {
    const provider = getProvider();
    const rawResult = await withTimeout(provider.extract(parsed.data));

    const validated = ExtractResponseSchema.safeParse(rawResult);
    if (!validated.success) {
      return apiError("AI_INVALID", "Invalid AI response", 502);
    }

    const verifiedPoints = verifyExtractedPoints(
      validated.data.points,
      parsed.data.request
    );

    return NextResponse.json({
      points: verifiedPoints,
      vagueWords: validated.data.vagueWords,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
