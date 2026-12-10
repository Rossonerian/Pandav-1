// STUB(Arnav): placeholder until Arnav lands real impl
import { NextResponse } from "next/server";
import { getProvider } from "@/ai/provider";
import {
  FollowupRequestSchema,
  FollowupResponseSchema,
} from "@/ai/schemas";

export const dynamic = "force-dynamic";

class TimeoutError extends Error {
  constructor() {
    super("AI request timed out");
  }
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: { code: "BAD_INPUT", message: "Invalid JSON body" } },
      { status: 400 }
    );
  }

  const parsed = FollowupRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "BAD_INPUT", message: "Invalid request payload" } },
      { status: 400 }
    );
  }

  const envTimeout = Number(process.env.AI_TIMEOUT_MS);
  const timeoutMs = Number.isFinite(envTimeout) && envTimeout > 0 ? envTimeout : 30000;
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    const provider = getProvider();
    const rawResult = await Promise.race([
      provider.followup(parsed.data),
      new Promise<never>((_, reject) =>
        (timer = setTimeout(() => reject(new TimeoutError()), timeoutMs))
      ),
    ]);

    const validated = FollowupResponseSchema.safeParse(rawResult);
    if (!validated.success) {
      return NextResponse.json(
        { error: { code: "AI_INVALID", message: "Invalid AI response" } },
        { status: 502 }
      );
    }

    return NextResponse.json(validated.data);
  } catch (err) {
    if (err instanceof TimeoutError) {
      return NextResponse.json(
        { error: { code: "AI_TIMEOUT", message: "AI request timed out" } },
        { status: 504 }
      );
    }
    return NextResponse.json(
      { error: { code: "INTERNAL", message: "Internal server error" } },
      { status: 500 }
    );
  } finally {
    if (timer) clearTimeout(timer);
  }
}
