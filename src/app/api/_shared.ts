import { NextResponse } from "next/server";
import { AiError } from "@/ai/provider";
import type { ApiErrorCode } from "@/ai/schemas";

export class TimeoutError extends Error {
  constructor() {
    super("AI request timed out");
  }
}

export function apiError(
  code: ApiErrorCode,
  message: string,
  status: number
): NextResponse {
  return NextResponse.json({ error: { code, message } }, { status });
}

export function getTimeoutMs(): number {
  const envTimeout = Number(process.env.AI_TIMEOUT_MS);
  return Number.isFinite(envTimeout) && envTimeout > 0 ? envTimeout : 30_000;
}

export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs = getTimeoutMs()
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new TimeoutError()), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function handleRouteError(err: unknown): NextResponse {
  if (err instanceof TimeoutError) {
    return apiError("AI_TIMEOUT", "AI request timed out", 504);
  }
  if (err instanceof AiError) {
    const statusMap: Record<ApiErrorCode, number> = {
      BAD_INPUT: 400,
      RATE_LIMITED: 429,
      AI_INVALID: 502,
      AI_TIMEOUT: 504,
      INTERNAL: 500,
    };
    return apiError(err.code, err.message, statusMap[err.code]);
  }
  return apiError("INTERNAL", "Internal server error", 500);
}
