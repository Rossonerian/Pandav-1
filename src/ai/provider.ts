// STUB(Arnav): placeholder until Arnav lands real impl
import { mockProvider } from "./mockProvider";
import type {
  FollowupRequest,
  FollowupResponse,
  QuestionRequest,
  QuestionResponse,
} from "./schemas";

export interface AiProvider {
  question(input: QuestionRequest): Promise<QuestionResponse>;
  followup(input: FollowupRequest): Promise<FollowupResponse>;
}

export function getProvider(): AiProvider {
  const provider = process.env.AI_PROVIDER ?? "mock";
  if (provider === "mock") {
    return mockProvider;
  }
  throw new Error("provider not configured");
}
