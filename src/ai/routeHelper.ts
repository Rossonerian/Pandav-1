import { NextResponse } from "next/server";
import type { z } from "zod";
import {
  AiInvalidError,
  AiTimeoutError,
  AiTransientError,
  getDefaultTimeoutMs,
} from "./provider";
import type { ApiErrorCode } from "./schemas";

export function apiError(
  code: ApiErrorCode,
  message: string,
  status: number
): NextResponse {
  return NextResponse.json({ error: { code, message } }, { status });
}

export async function parseAndRunAiRoute<TReq, TRes>(
  req: Request,
  reqSchema: z.ZodType<TReq>,
  resSchema: z.ZodType<TRes>,
  handler: (input: TReq) => Promise<TRes>
): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("BAD_INPUT", "Invalid JSON body", 400);
  }

  const parsed = reqSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("BAD_INPUT", "Invalid request payload", 400);
  }

  const timeoutMs = getDefaultTimeoutMs();
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    const rawResult = await Promise.race([
      handler(parsed.data),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new AiTimeoutError()), timeoutMs);
      }),
    ]);

    const validated = resSchema.safeParse(rawResult);
    if (!validated.success) {
      return apiError("AI_INVALID", "Invalid AI response", 502);
    }

    return NextResponse.json(validated.data);
  } catch (err) {
    if (err instanceof AiTimeoutError) {
      return apiError("AI_TIMEOUT", "AI request timed out", 504);
    }
    if (err instanceof AiInvalidError) {
      return apiError("AI_INVALID", "Invalid AI response", 502);
    }
    if (err instanceof AiTransientError && err.status === 429) {
      return apiError(
        "RATE_LIMITED",
        "AI provider rate limit exceeded",
        429
      );
    }
    return apiError("INTERNAL", "Internal server error", 500);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
