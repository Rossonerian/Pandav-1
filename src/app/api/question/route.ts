import { NextResponse } from "next/server";
import { getProvider } from "@/ai/provider";
import { QuestionRequestSchema, QuestionResponseSchema } from "@/ai/schemas";
import { apiError, handleRouteError, withTimeout } from "../_shared";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("BAD_INPUT", "Invalid JSON body", 400);
  }

  const parsed = QuestionRequestSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("BAD_INPUT", "Invalid request payload", 400);
  }

  try {
    const provider = getProvider();
    const rawResult = await withTimeout(provider.question(parsed.data));

    const validated = QuestionResponseSchema.safeParse(rawResult);
    if (!validated.success) {
      return apiError("AI_INVALID", "Invalid AI response", 502);
    }

    return NextResponse.json(validated.data);
  } catch (err) {
    return handleRouteError(err);
  }
}
