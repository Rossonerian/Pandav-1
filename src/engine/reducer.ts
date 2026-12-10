// STUB(Divyansh Raj): placeholder until Divyansh Raj lands real impl
import { computeClarity } from "./clarity";
import { buildClientQuestions } from "./clientQuestions";
import type { Brief, Mode, Point, Question, Status } from "./types";
import { normalise, verifyQuote } from "./verify";

export type Action =
  | { type: "LOAD"; brief: Brief }
  | { type: "RESET"; brief: Brief }
  | { type: "ADD_QUESTION"; question: Question }
  | { type: "ANSWER_QUESTION"; questionId: string; answer: string; at: string }
  | { type: "ASK_CLIENT"; questionId: string }
  | { type: "EDIT_POINT"; pointId: string; text: string }
  | { type: "SET_STATUS"; pointId: string; status: Status };

export type ChangeSummary = {
  pointId: string;
  statusBefore: Status;
  statusAfter: Status;
  clarityBefore: number;
  clarityAfter: number;
  changed: boolean;
};

const DONT_KNOW = new Set(["not sure", "don't know", "dont know", "skip"]);

export function followUpDepth(questions: Question[], pointId: string): number {
  return questions.filter(
    (q) => q.pointId === pointId && q.type === "follow_up"
  ).length;
}

export function diffBriefs(
  before: Brief,
  after: Brief,
  pointId: string
): ChangeSummary {
  const bPoint = before.points.find((p) => p.id === pointId);
  const aPoint = after.points.find((p) => p.id === pointId);
  const statusBefore: Status = bPoint?.status ?? "missing";
  const statusAfter: Status = aPoint?.status ?? "missing";
  return {
    pointId,
    statusBefore,
    statusAfter,
    clarityBefore: before.clarity,
    clarityAfter: after.clarity,
    changed:
      statusBefore !== statusAfter || before.clarity !== after.clarity,
  };
}

function withClarityAndTime(brief: Brief, at?: string): Brief {
  return {
    ...brief,
    clarity: computeClarity(brief.points),
    updatedAt: at ?? new Date().toISOString(),
  };
}

export function reducer(state: Brief, action: Action): Brief {
  switch (action.type) {
    case "LOAD":
    case "RESET": {
      return withClarityAndTime(action.brief);
    }

    case "ADD_QUESTION": {
      if (
        action.question.type === "follow_up" &&
        followUpDepth(state.questions, action.question.pointId) >= 2
      ) {
        return withClarityAndTime(state);
      }
      return withClarityAndTime({
        ...state,
        questions: [...state.questions, action.question],
      });
    }

    case "ANSWER_QUESTION": {
      const targetQ = state.questions.find((q) => q.id === action.questionId);
      if (!targetQ) {
        return withClarityAndTime(state, action.at);
      }

      const updatedQuestions = state.questions.map((q) =>
        q.id === action.questionId
          ? { ...q, answer: action.answer, answeredAt: action.at }
          : q
      );

      const normAnswer = normalise(action.answer);
      const nextBriefWithQ: Brief = {
        ...state,
        questions: updatedQuestions,
      };

      if (DONT_KNOW.has(normAnswer)) {
        return withClarityAndTime(nextBriefWithQ, action.at);
      }

      const updatedPoints: Point[] = state.points.map((p) => {
        if (p.id !== targetQ.pointId) return p;

        if (
          targetQ.type === "lock_or_flex" &&
          (normAnswer === "lock" || normAnswer === "flex")
        ) {
          const mode: Mode = normAnswer;
          return {
            ...p,
            mode,
            status: "confirmed",
            evidence: {
              source: "answer",
              quote: action.answer,
              questionId: targetQ.id,
            },
          };
        }

        if (targetQ.type === "cut" && normAnswer === "cut it") {
          return {
            ...p,
            priority: "nice",
            kind: "out_of_scope",
            status: "confirmed",
            evidence: {
              source: "answer",
              quote: action.answer,
              questionId: targetQ.id,
            },
          };
        }

        const trimmed = action.answer.trim();
        const canConfirm = verifyQuote(trimmed, nextBriefWithQ);
        if (!canConfirm) return p;
        return {
          ...p,
          evidence: {
            source: "answer",
            quote: trimmed,
            questionId: targetQ.id,
          },
          status: "confirmed",
        };
      });

      return withClarityAndTime(
        {
          ...nextBriefWithQ,
          points: updatedPoints,
        },
        action.at
      );
    }

    case "ASK_CLIENT": {
      const targetQ = state.questions.find((q) => q.id === action.questionId);
      if (!targetQ) {
        return withClarityAndTime(state);
      }

      const updatedQuestions = state.questions.map((q) =>
        q.id === action.questionId ? { ...q, askedTo: "client" as const } : q
      );

      const updatedPoints = state.points.map((p) =>
        p.id === targetQ.pointId
          ? { ...p, status: "on_hold" as const, owner: "client" as const }
          : p
      );

      const nextState: Brief = {
        ...state,
        questions: updatedQuestions,
        points: updatedPoints,
      };

      return withClarityAndTime({
        ...nextState,
        clientQuestions: buildClientQuestions(nextState),
      });
    }

    case "EDIT_POINT": {
      const updatedPoints = state.points.map((p) =>
        p.id === action.pointId
          ? { ...p, text: action.text, editedByUser: true }
          : p
      );
      return withClarityAndTime({
        ...state,
        points: updatedPoints,
      });
    }

    case "SET_STATUS": {
      const updatedPoints = state.points.map((p) => {
        if (p.id !== action.pointId) return p;
        if (action.status === "confirmed") {
          if (!p.evidence || !verifyQuote(p.evidence.quote, state)) {
            return p;
          }
        }
        return { ...p, status: action.status };
      });
      return withClarityAndTime({
        ...state,
        points: updatedPoints,
      });
    }
  }
}
