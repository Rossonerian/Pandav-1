import { z } from "zod";
import type {
  Evidence,
  Kind,
  Mode,
  Point,
  Priority,
  Question,
  QuestionType,
  Status,
  Task,
  TeamMember,
} from "@/engine/types";

export const StatusSchema: z.ZodType<Status> = z.enum([
  "confirmed",
  "unclear",
  "missing",
  "on_hold",
]);

export const ModeSchema: z.ZodType<Mode> = z.enum(["lock", "flex", "unset"]);

export const PrioritySchema: z.ZodType<Priority> = z.enum([
  "must",
  "should",
  "nice",
]);

export const KindSchema: z.ZodType<Kind> = z.enum([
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

export const EvidenceSchema: z.ZodType<Evidence> = z.object({
  source: z.enum(["request", "answer", "client"]),
  quote: z.string(),
  questionId: z.string().optional(),
});

export const PointSchema: z.ZodType<Point> = z.object({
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

export const QuestionTypeSchema: z.ZodType<QuestionType> = z.enum([
  "pin_down",
  "cut",
  "lock_or_flex",
  "done",
  "follow_up",
]);

export const QuestionSchema: z.ZodType<Question> = z.object({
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

export const TeamMemberSchema: z.ZodType<TeamMember> = z.object({
  id: z.string(),
  name: z.string().min(1).max(120),
  skills: z.array(z.string().max(80)),
  hoursPerWeek: z.number().min(0).max(168),
});

export const TaskSchema: z.ZodType<Task> = z.object({
  id: z.string(),
  title: z.string().min(1),
  pointIds: z.array(z.string()).min(1),
  ownerId: z.string().nullable(),
  onHold: z.boolean(),
  reason: z.string(),
});

export const IntakeSchema = z.object({
  who: z.string().max(300).optional(),
  action: z.string().max(500).optional(),
  byWhen: z.string().max(300).optional(),
});

export const ExtractRequestSchema = z.object({
  request: z.string().trim().min(1).max(8000),
  intake: IntakeSchema.optional(),
});

export const ExtractResponseSchema = z.object({
  points: z.array(PointSchema),
  vagueWords: z.array(z.string()),
});

export const QuestionRequestSchema = z.object({
  point: PointSchema,
  context: z.object({
    request: z.string().max(8000),
    answered: z.array(QuestionSchema),
  }),
});

export const QuestionResponseSchema = z.object({
  text: z.string().min(1),
  why: z.string().min(1),
  quickReplies: z.array(z.string().min(1)).min(2).max(4),
  type: QuestionTypeSchema,
});

export const FollowupRequestSchema = z.object({
  question: QuestionSchema,
  answer: z.string().max(2000),
});

export const FollowupResponseSchema = z.object({
  followUp: z
    .object({
      text: z.string().min(1),
      why: z.string().min(1),
      quickReplies: z.array(z.string().min(1)).min(2).max(4),
    })
    .nullable(),
});

export const TeamSplitRequestSchema = z.object({
  points: z.array(PointSchema),
  team: z.array(TeamMemberSchema).min(1),
});

export const TeamSplitResponseSchema = z.object({
  tasks: z.array(TaskSchema),
});

export const ApiErrorCodeSchema = z.enum([
  "BAD_INPUT",
  "RATE_LIMITED",
  "AI_TIMEOUT",
  "AI_INVALID",
  "INTERNAL",
]);

export const ApiErrorSchema = z.object({
  error: z.object({
    code: ApiErrorCodeSchema,
    message: z.string(),
  }),
});

export type ExtractRequest = z.infer<typeof ExtractRequestSchema>;
export type ExtractResponse = z.infer<typeof ExtractResponseSchema>;
export type QuestionRequest = z.infer<typeof QuestionRequestSchema>;
export type QuestionResponse = z.infer<typeof QuestionResponseSchema>;
export type FollowupRequest = z.infer<typeof FollowupRequestSchema>;
export type FollowupResponse = z.infer<typeof FollowupResponseSchema>;
export type TeamSplitRequest = z.infer<typeof TeamSplitRequestSchema>;
export type TeamSplitResponse = z.infer<typeof TeamSplitResponseSchema>;
export type ApiErrorCode = z.infer<typeof ApiErrorCodeSchema>;
export type ApiError = z.infer<typeof ApiErrorSchema>;
