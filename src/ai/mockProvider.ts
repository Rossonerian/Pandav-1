// STUB(Arnav): placeholder until Arnav lands real impl
import type { AiProvider } from "./provider";
import type {
  FollowupRequest,
  FollowupResponse,
  QuestionRequest,
  QuestionResponse,
} from "./schemas";

const QUICK_REPLIES_BY_KIND: Record<string, string[]> = {
  date: ["End of June", "Mid July", "Not sure"],
  budget: ["Under £2k", "£2k–£3k", "Not sure"],
  feature: ["Yes, needed at launch", "Later phase", "Not sure"],
  audience: ["Local customers", "Event organisers", "Not sure"],
};

const DEFAULT_QUICK_REPLIES = ["Yes", "No", "Not sure"];

function maybeDelay(): Promise<void> {
  if (process.env.NODE_ENV === "test") {
    return Promise.resolve();
  }
  return new Promise((resolve) => setTimeout(resolve, 300));
}

export const mockProvider: AiProvider = {
  async question(input: QuestionRequest): Promise<QuestionResponse> {
    await maybeDelay();
    const { point } = input;
    const vague = point.vagueWords.length > 0 ? point.vagueWords[0] : null;
    const why = `Asked because this is a ${point.priority} point marked ${point.status}${
      vague ? ` with the vague word "${vague}"` : ""
    }.`;

    if (point.priority === "nice" && point.status === "missing") {
      return {
        type: "cut",
        text: `Should "${point.text}" stay in this project, or be cut?`,
        why,
        quickReplies: ["Keep it", "Cut it"],
      };
    }

    if (
      (point.kind === "style" ||
        point.kind === "date" ||
        point.kind === "budget") &&
      point.mode === "unset"
    ) {
      return {
        type: "lock_or_flex",
        text: `Is "${point.text}" fixed, or flexible?`,
        why,
        quickReplies: ["Lock", "Flex", "Not sure"],
      };
    }

    const text = vague
      ? `The request says "${vague}". What does that mean concretely for: ${point.text}?`
      : `The request doesn't say: ${point.text}. What should it be?`;

    const quickReplies =
      QUICK_REPLIES_BY_KIND[point.kind] ?? DEFAULT_QUICK_REPLIES;

    return {
      type: "pin_down",
      text,
      why,
      quickReplies,
    };
  },

  async followup(input: FollowupRequest): Promise<FollowupResponse> {
    await maybeDelay();
    const norm = input.answer.toLowerCase();
    if (
      input.question.type !== "follow_up" &&
      (norm.includes("maybe") || norm.includes("depends"))
    ) {
      return {
        followUp: {
          text: `You said "${input.answer}". What would decide it?`,
          why: "Your answer left the point open.",
          quickReplies: ["Ask the client", "I'll decide later"],
        },
      };
    }
    return { followUp: null };
  },
};
