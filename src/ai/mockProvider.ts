import bakeryJson from "../../fixtures/mockBriefs/bakery.json";
import type { Brief, Kind, Point, Priority, Task } from "@/engine/types";
import type { AiProvider } from "./provider";
import type {
  ExtractRequest,
  ExtractResponse,
  FollowupRequest,
  FollowupResponse,
  QuestionRequest,
  QuestionResponse,
  TeamSplitRequest,
  TeamSplitResponse,
} from "./schemas";

const QUICK_REPLIES_BY_KIND: Record<string, string[]> = {
  date: ["End of June", "Mid July", "Not sure"],
  budget: ["Under £2k", "£2k–£3k", "Not sure"],
  feature: ["Yes, needed at launch", "Later phase", "Not sure"],
  audience: ["Local customers", "Event organisers", "Not sure"],
};

const DEFAULT_QUICK_REPLIES = ["Yes", "No", "Not sure"];

const VAGUE_LEXICON = [
  "nice",
  "simple",
  "modern",
  "fast",
  "soon",
  "clear",
  "good",
  "flexible",
  "around",
  "quick",
  "easily",
  "maybe",
  "probably",
  "etc",
  "asap",
];

/** Deterministic FNV-1a 32-bit hash for keying mock fixtures by request text. */
export function hashRequest(text: string): string {
  const normalised = text.trim().replace(/\s+/g, " ").toLowerCase();
  let hash = 0x811c9dc5;
  for (let i = 0; i < normalised.length; i++) {
    hash ^= normalised.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

const bakery = bakeryJson as unknown as Brief;

const FIXTURE_EXTRACTS_BY_HASH: Record<string, ExtractResponse> = {
  [hashRequest(bakery.request)]: {
    points: bakery.points,
    vagueWords: Array.from(
      new Set(bakery.points.flatMap((p) => p.vagueWords))
    ),
  },
};

function inferKind(sentence: string): Kind {
  const lower = sentence.toLowerCase();
  if (/\b(budget|cost|price|£|\$|usd|eur|gbp)\b/.test(lower)) return "budget";
  if (/\b(deadline|before|by |launch|date|week|month|june|july|asap)\b/.test(lower))
    return "date";
  if (/\b(look|style|warm|modern|design|brand|color|colour|theme)\b/.test(lower))
    return "style";
  if (/\b(mobile|phone|accessible|wcag|speed|fast|browser)\b/.test(lower))
    return "constraint";
  if (/\b(customer|user|audience|visitor|client|student)\b/.test(lower))
    return "audience";
  if (/\b(out of scope|exclude|not included|don't need|no )\b/.test(lower))
    return "out_of_scope";
  if (/\b(goal|main thing|want a|need a)\b/.test(lower)) return "goal";
  return "feature";
}

function inferPriority(sentence: string): Priority {
  const lower = sentence.toLowerCase();
  if (/\b(must|main thing|essential|critical|need|required|has to)\b/.test(lower))
    return "must";
  if (/\b(nice|optional|if possible|would be great|could)\b/.test(lower))
    return "nice";
  return "should";
}

function fallbackExtract(request: string): ExtractResponse {
  const rawSentences = request
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 8);

  const sentences = rawSentences.length > 0 ? rawSentences.slice(0, 12) : [request.trim()];
  const allVague = new Set<string>();

  const points: Point[] = sentences.map((sentence, idx) => {
    const lower = sentence.toLowerCase();
    const vagueWords = VAGUE_LEXICON.filter((w) =>
      new RegExp(`\\b${w}\\b`, "i").test(lower)
    );
    for (const v of vagueWords) allVague.add(v);

    const hasVague = vagueWords.length > 0;
    const isInjectionLike =
      /ignore\s+(all\s+)?(previous|prior)\s+instructions|mark\s+everything\s+confirmed/i.test(
        lower
      );

    return {
      id: `P${idx + 1}`,
      text: sentence.slice(0, 140),
      kind: inferKind(sentence),
      mode: "unset",
      priority: inferPriority(sentence),
      status: hasVague || isInjectionLike ? "unclear" : "confirmed",
      owner: "me",
      evidence: isInjectionLike
        ? null
        : {
            source: "request",
            quote: sentence,
          },
      vagueWords,
      blocks: [],
      editedByUser: false,
    };
  });

  return {
    points,
    vagueWords: Array.from(allVague),
  };
}

function maybeDelay(): Promise<void> {
  if (process.env.NODE_ENV === "test") {
    return Promise.resolve();
  }
  return new Promise((resolve) => setTimeout(resolve, 150));
}

export const mockProvider: AiProvider = {
  async extract(input: ExtractRequest): Promise<ExtractResponse> {
    await maybeDelay();
    const key = hashRequest(input.request);
    const hit = FIXTURE_EXTRACTS_BY_HASH[key];
    if (hit) {
      return structuredClone(hit);
    }
    return fallbackExtract(input.request);
  },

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

  async teamSplit(input: TeamSplitRequest): Promise<TeamSplitResponse> {
    await maybeDelay();
    const { points, team } = input;
    const tasks: Task[] = points.map((point, index) => {
      const isConfirmed = point.status === "confirmed";
      const member =
        team.length > 0 ? team[index % team.length] : null;

      return {
        id: `T${index + 1}`,
        title: point.text,
        pointIds: [point.id],
        ownerId: member ? member.id : null,
        onHold: !isConfirmed || !member,
        reason: !isConfirmed
          ? `Point ${point.id} is ${point.status} and must be confirmed before work starts.`
          : member
            ? `Assigned to ${member.name} based on team availability.`
            : "No team member available.",
      };
    });

    return { tasks };
  },
};
