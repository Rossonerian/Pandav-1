// STUB(Arnav): placeholder until Arnav lands real impl
import { z } from "zod";

export const StatusSchema = z.enum([
  "confirmed",
  "unclear",
  "missing",
  "on_hold",
]);
export const ModeSchema = z.enum(["lock", "flex", "unset"]);
export const PrioritySchema = z.enum(["must", "should", "nice"]);
export const KindSchema = z.enum([
  "goal",
  "audience",
  "scope",
  "out_of_scope",
  "feature",
  "style",
  "constraint",
  "date",
  "budget",
  "owner",
  "success",
]);

export const EvidenceSchema = z.object({
  source: z.enum(["request", "answer", "client"]),
  quote: z.string(),
  questionId: z.string().optional(),
});

export const PointSchema = z.object({
  id: z.string(),
  text: z.string(),
  kind: KindSchema,
  mode: ModeSchema,
  priority: PrioritySchema,
  status: StatusSchema,
  owner: z.enum(["me", "client"]),
  evidence: EvidenceSchema.nullable(),
  vagueWords: z.array(z.string()),
  blocks: z.array(z.string()),
  editedByUser: z.boolean(),
});

export const QuestionTypeSchema = z.enum([
  "pin_down",
  "cut",
  "lock_or_flex",
  "done",
  "follow_up",
]);

export const QuestionSchema = z.object({
  id: z.string(),
  pointId: z.string(),
  type: QuestionTypeSchema,
  text: z.string(),
  why: z.string(),
  quickReplies: z.array(z.string()),
  askedTo: z.enum(["me", "client"]),
  answer: z.string().optional(),
  answeredAt: z.string().optional(),
});

export const QuestionRequestSchema = z.object({
  point: PointSchema,
  context: z.object({
    request: z.string().max(8000),
    answered: z.array(QuestionSchema),
  }),
});

export const QuestionResponseSchema = z.object({
  text: z.string(),
  why: z.string(),
  quickReplies: z.array(z.string()).min(2).max(4),
  type: QuestionTypeSchema,
});

export const FollowupRequestSchema = z.object({
  question: QuestionSchema,
  answer: z.string().max(2000),
});

export const FollowupResponseSchema = z.object({
  followUp: z
    .object({
      text: z.string(),
      why: z.string(),
      quickReplies: z.array(z.string()).min(2).max(4),
    })
    .nullable(),
});

export const ApiErrorSchema = z.object({
  error: z.object({
    code: z.enum([
      "BAD_INPUT",
      "RATE_LIMITED",
      "AI_TIMEOUT",
      "AI_INVALID",
      "INTERNAL",
    ]),
    message: z.string(),
  }),
});

export type QuestionRequest = z.infer<typeof QuestionRequestSchema>;
export type QuestionResponse = z.infer<typeof QuestionResponseSchema>;
export type FollowupRequest = z.infer<typeof FollowupRequestSchema>;
export type FollowupResponse = z.infer<typeof FollowupResponseSchema>;
export type ApiError = z.infer<typeof ApiErrorSchema>;
