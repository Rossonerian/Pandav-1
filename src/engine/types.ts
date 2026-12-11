// Frozen v1 wire types. Keep local decisions and diagnostics outside this contract.

export type Status = "confirmed" | "unclear" | "missing" | "on_hold";
export type Mode = "lock" | "flex" | "unset";
export type Priority = "must" | "should" | "nice";
export type Kind =
  | "goal"
  | "audience"
  | "scope"
  | "out_of_scope"
  | "feature"
  | "style"
  | "constraint"
  | "date"
  | "budget"
  | "owner"
  | "success";

export type Evidence = {
  source: "request" | "answer" | "client";
  quote: string;
  questionId?: string;
};

export type Point = {
  id: string; // "P1", "P2"...
  text: string; // plain-language requirement
  kind: Kind;
  mode: Mode;
  priority: Priority;
  status: Status;
  owner: "me" | "client";
  evidence: Evidence | null; // null => cannot be confirmed
  vagueWords: string[];
  blocks: string[]; // ids of points depending on this one
  editedByUser: boolean;
};

export type QuestionType =
  | "pin_down"
  | "cut"
  | "lock_or_flex"
  | "done"
  | "follow_up";

export type Question = {
  id: string;
  pointId: string;
  type: QuestionType;
  text: string;
  why: string;
  quickReplies: string[];
  askedTo: "me" | "client";
  answer?: string;
  answeredAt?: string;
};

export type TeamMember = {
  id: string;
  name: string;
  skills: string[];
  hoursPerWeek: number;
};

export type Task = {
  id: string;
  title: string;
  pointIds: string[];
  ownerId: string | null;
  onHold: boolean;
  reason: string;
};

export type Brief = {
  version: 1;
  request: string; // untouched original
  intake: { who: string; action: string; byWhen: string };
  points: Point[];
  questions: Question[];
  clientQuestions: string[]; // ranked, max ~7
  team: TeamMember[];
  tasks: Task[];
  clarity: number; // 0..1, computed by code only
  readback: {
    status: "draft" | "sent" | "approved";
    corrections: { pointId: string; text: string }[];
  };
  createdAt: string;
  updatedAt: string;
};
