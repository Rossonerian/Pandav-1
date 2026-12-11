import { z } from "zod";
import type { Brief } from "./types";

export const StatusSchema = z.enum([
  "confirmed",
  "unclear",
  "missing",
  "on_hold",
]);

export const ModeSchema = z.enum(["lock", "flex", "unset"]);

export const PrioritySchema = z.enum([
  "must",
  "should",
  "nice",
]);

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

export const TeamMemberSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(120),
  skills: z.array(z.string().max(80)),
  hoursPerWeek: z.number().finite().min(0).max(168),
});

export const TaskSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  pointIds: z.array(z.string()).min(1),
  ownerId: z.string().nullable(),
  onHold: z.boolean(),
  reason: z.string(),
});

export const IntakeSchema = z.object({
  who: z.string(),
  action: z.string(),
  byWhen: z.string(),
});

export const ReadbackSchema = z.object({
  status: z.enum(["draft", "sent", "approved"]),
  corrections: z.array(z.object({ pointId: z.string(), text: z.string() })),
});

// Structural validation only. Check references and receipts against the parsed brief.
export const BriefSchema = z.object({
  version: z.literal(1),
  request: z.string().max(8000),
  intake: IntakeSchema,
  points: z.array(PointSchema),
  questions: z.array(QuestionSchema),
  clientQuestions: z.array(z.string()).max(7),
  team: z.array(TeamMemberSchema),
  tasks: z.array(TaskSchema),
  clarity: z.number().finite().min(0).max(1),
  readback: ReadbackSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
}) satisfies z.ZodType<Brief>;
