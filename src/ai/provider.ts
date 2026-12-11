import { z } from "zod";
import { mockProvider } from "./mockProvider";
import {
  buildExtractPrompt,
  buildFollowupPrompt,
  buildQuestionPrompt,
  buildTeamSplitPrompt,
} from "./prompts";
import {
  ExtractResponseSchema,
  FollowupResponseSchema,
  QuestionResponseSchema,
  TeamSplitResponseSchema,
  type ApiErrorCode,
  type ExtractRequest,
  type ExtractResponse,
  type FollowupRequest,
  type FollowupResponse,
  type QuestionRequest,
  type QuestionResponse,
  type TeamSplitRequest,
  type TeamSplitResponse,
} from "./schemas";

export interface CompleteOptions<T> {
  system: string;
  user: string;
  schema: z.ZodType<T>;
  temperature?: number;
  timeoutMs?: number;
}

export class AiError extends Error {
  readonly code: ApiErrorCode;

  constructor(code: ApiErrorCode, message: string) {
    super(message);
    this.name = "AiError";
    this.code = code;
  }
}

export interface AiProvider {
  extract(input: ExtractRequest): Promise<ExtractResponse>;
  question(input: QuestionRequest): Promise<QuestionResponse>;
  followup(input: FollowupRequest): Promise<FollowupResponse>;
  teamSplit(input: TeamSplitRequest): Promise<TeamSplitResponse>;
}

const DEFAULT_TIMEOUT_MS = 30_000;
const MAX_HTTP_RETRIES = 2;
const RETRY_DELAYS_MS = [500, 1500];

function getTimeoutMs(override?: number): number {
  if (override && Number.isFinite(override) && override > 0) return override;
  const env = Number(process.env.AI_TIMEOUT_MS);
  return Number.isFinite(env) && env > 0 ? env : DEFAULT_TIMEOUT_MS;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*\n?([\s\S]*?)\n?```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

async function callProviderApi(params: {
  provider: string;
  apiKey: string;
  model: string;
  system: string;
  user: string;
  temperature: number;
  timeoutMs: number;
}): Promise<string> {
  const { provider, apiKey, model, system, user, temperature, timeoutMs } =
    params;

  let lastStatus = 0;
  for (let attempt = 0; attempt <= MAX_HTTP_RETRIES; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      let res: Response;

      if (provider === "anthropic") {
        res = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          signal: controller.signal,
          headers: {
            "content-type": "application/json",
            "x-api-key": apiKey,
            "anthropic-version": "2023-06-01",
          },
          body: JSON.stringify({
            model,
            max_tokens: 4096,
            temperature,
            system,
            messages: [{ role: "user", content: user }],
          }),
        });
      } else if (provider === "gemini") {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          model
        )}:generateContent?key=${encodeURIComponent(apiKey)}`;
        res = await fetch(url, {
          method: "POST",
          signal: controller.signal,
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: "user", parts: [{ text: user }] }],
            generationConfig: {
              temperature,
              responseMimeType: "application/json",
            },
          }),
        });
      } else {
        // Default: OpenAI-compatible chat completions
        const baseUrl =
          process.env.AI_BASE_URL ?? "https://api.openai.com/v1";
        res = await fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
          method: "POST",
          signal: controller.signal,
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            temperature,
            response_format: { type: "json_object" },
            messages: [
              { role: "system", content: system },
              { role: "user", content: user },
            ],
          }),
        });
      }

      lastStatus = res.status;

      if (res.status === 429 || res.status >= 500) {
        if (attempt < MAX_HTTP_RETRIES) {
          await sleep(RETRY_DELAYS_MS[attempt] ?? 1500);
          continue;
        }
        if (res.status === 429) {
          throw new AiError("RATE_LIMITED", "AI provider rate limited");
        }
        throw new AiError("INTERNAL", `AI provider error (${res.status})`);
      }

      if (!res.ok) {
        throw new AiError("INTERNAL", `AI provider rejected request (${res.status})`);
      }

      const data = (await res.json()) as Record<string, unknown>;

      if (provider === "anthropic") {
        const content = data.content as Array<{ text?: string }> | undefined;
        return content?.[0]?.text ?? "";
      }

      if (provider === "gemini") {
        const candidates = data.candidates as
          | Array<{ content?: { parts?: Array<{ text?: string }> } }>
          | undefined;
        return candidates?.[0]?.content?.parts?.[0]?.text ?? "";
      }

      const choices = data.choices as
        | Array<{ message?: { content?: string } }>
        | undefined;
      return choices?.[0]?.message?.content ?? "";
    } catch (err) {
      if (err instanceof AiError) throw err;
      if (err instanceof Error && err.name === "AbortError") {
        throw new AiError("AI_TIMEOUT", "AI request timed out");
      }
      if (attempt < MAX_HTTP_RETRIES) {
        await sleep(RETRY_DELAYS_MS[attempt] ?? 1500);
        continue;
      }
      throw new AiError(
        "INTERNAL",
        lastStatus ? `AI provider error (${lastStatus})` : "AI provider request failed"
      );
    } finally {
      clearTimeout(timer);
    }
  }

  throw new AiError("INTERNAL", "AI provider request failed");
}

/**
 * Calls the configured real AI provider, parses output with Zod, and retries
 * once with the validation error appended if parsing fails.
 */
export async function complete<T>(opts: CompleteOptions<T>): Promise<T> {
  const provider = (process.env.AI_PROVIDER ?? "mock").toLowerCase();
  const apiKey = process.env.AI_API_KEY ?? "";
  const model = process.env.AI_MODEL ?? "";

  if (!apiKey || !model) {
    throw new AiError(
      "INTERNAL",
      "AI_API_KEY and AI_MODEL must be configured for non-mock providers"
    );
  }

  const temperature = opts.temperature ?? 0.2;
  const timeoutMs = getTimeoutMs(opts.timeoutMs);

  let currentUser = opts.user;
  for (let schemaAttempt = 0; schemaAttempt < 2; schemaAttempt++) {
    const raw = await callProviderApi({
      provider,
      apiKey,
      model,
      system: opts.system,
      user: currentUser,
      temperature,
      timeoutMs,
    });

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(extractJsonText(raw));
    } catch {
      if (schemaAttempt === 0) {
        currentUser = `${opts.user}\n\nPREVIOUS OUTPUT WAS NOT VALID JSON. Return ONLY valid JSON matching the schema.`;
        continue;
      }
      throw new AiError("AI_INVALID", "AI response was not valid JSON");
    }

    const validated = opts.schema.safeParse(parsedJson);
    if (validated.success) {
      return validated.data;
    }

    if (schemaAttempt === 0) {
      const issues = validated.error.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ");
      currentUser = `${opts.user}\n\nPREVIOUS OUTPUT FAILED VALIDATION: ${issues}. Fix these issues and return ONLY valid JSON.`;
      continue;
    }

    throw new AiError("AI_INVALID", "AI response failed schema validation");
  }

  throw new AiError("AI_INVALID", "AI response failed schema validation");
}

const realProvider: AiProvider = {
  extract(input) {
    const prompt = buildExtractPrompt(input.request, input.intake);
    return complete({ ...prompt, schema: ExtractResponseSchema });
  },
  question(input) {
    const prompt = buildQuestionPrompt(input);
    return complete({ ...prompt, schema: QuestionResponseSchema });
  },
  followup(input) {
    const prompt = buildFollowupPrompt(input);
    return complete({ ...prompt, schema: FollowupResponseSchema });
  },
  teamSplit(input) {
    const prompt = buildTeamSplitPrompt(input);
    return complete({ ...prompt, schema: TeamSplitResponseSchema });
  },
};

export function getProvider(): AiProvider {
  const provider = (process.env.AI_PROVIDER ?? "mock").toLowerCase();
  if (provider === "mock") {
    return mockProvider;
  }
  if (
    provider === "openai" ||
    provider === "anthropic" ||
    provider === "gemini"
  ) {
    return realProvider;
  }
  throw new AiError("INTERNAL", `Unknown AI_PROVIDER: ${provider}`);
}
