import { describe, it, expect } from "vitest";
import { z } from "zod";
import bakeryJson from "../../fixtures/mockBriefs/bakery.json";
import type { Brief, Question } from "@/engine/types";
import { computeClarity, shouldStopInterview } from "@/engine/clarity";
import { nextPoint, scorePoint } from "@/engine/rank";
import { normalise, verifyQuote } from "@/engine/verify";
import { reducer, diffBriefs, followUpDepth } from "@/engine/reducer";
import { PointSchema, QuestionSchema } from "@/ai/schemas";

const bakery = bakeryJson as unknown as Brief;

const BriefSchema = z.object({
  version: z.literal(1),
  request: z.string().min(1).max(8000),
  intake: z.object({
    who: z.string(),
    action: z.string(),
    byWhen: z.string(),
  }),
  points: z.array(PointSchema).min(1),
  questions: z.array(QuestionSchema),
  clientQuestions: z.array(z.string()).max(7),
  team: z.array(z.unknown()),
  tasks: z.array(z.unknown()),
  clarity: z.number().min(0).max(1),
  readback: z.object({
    status: z.enum(["draft", "sent", "approved"]),
    corrections: z.array(z.object({ pointId: z.string(), text: z.string() })),
  }),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const AT = "2026-12-10T10:00:00.000Z";

function question(id: string, pointId: string, text = `Question ${id}?`): Question {
  return {
    id,
    pointId,
    type: "pin_down",
    text,
    why: "test",
    quickReplies: ["Yes", "No"],
    askedTo: "me",
  };
}

describe("fixture: bakery.json", () => {
  it("conforms to the Brief shape (version 1)", () => {
    const result = BriefSchema.safeParse(bakery);
    expect(result.success).toBe(true);
    expect(bakery.version).toBe(1);
  });

  it("has 10 points with unique ids", () => {
    expect(bakery.points).toHaveLength(10);
    const ids = bakery.points.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("computeClarity", () => {
  it("matches the fixture clarity (section 8 formula)", () => {
    expect(computeClarity(bakery.points)).toBeCloseTo(bakery.clarity, 10);
  });

  it("returns 0 for an empty point list (zero-weight guard)", () => {
    expect(computeClarity([])).toBe(0);
  });

  it("does not stop the bakery interview at the start", () => {
    expect(shouldStopInterview(bakery)).toBe(false);
  });
});

describe("nextPoint", () => {
  it("never returns confirmed, on_hold or skipped points", () => {
    const first = nextPoint(bakery, []);
    expect(first).not.toBeNull();
    expect(["unclear", "missing"]).toContain(first!.status);

    const skipped = nextPoint(bakery, ["P7"]);
    expect(skipped?.id).not.toBe("P7");

    const onHold = {
      ...bakery,
      points: bakery.points.map((p) =>
        p.id === "P7" ? { ...p, status: "on_hold" as const } : p
      ),
    };
    expect(nextPoint(onHold, [])?.id).not.toBe("P7");

    for (const p of bakery.points.filter((x) => x.status === "confirmed")) {
      expect(nextPoint(bakery, [])?.id).not.toBe(p.id);
    }
  });

  it("follows section 8 score order", () => {
    const order: string[] = [];
    const skip: string[] = [];
    for (;;) {
      const p = nextPoint(bakery, skip);
      if (!p) break;
      order.push(p.id);
      skip.push(p.id);
    }
    // Scores: P7=6, P5=3 (style, yes/no tie-break), P3=3, P8=3, P9=3, P10=2, P6=1.5
    expect(order).toEqual(["P7", "P5", "P3", "P8", "P9", "P10", "P6"]);

    const scores = order.map((id) =>
      scorePoint(bakery.points.find((p) => p.id === id)!)
    );
    for (let i = 1; i < scores.length; i++) {
      expect(scores[i]).toBeLessThanOrEqual(scores[i - 1]);
    }
  });
});

describe("verifyQuote and normalise", () => {
  it("returns true for every confirmed quote in the fixture", () => {
    const confirmed = bakery.points.filter(
      (p) => p.status === "confirmed" && p.evidence
    );
    expect(confirmed.length).toBeGreaterThan(0);
    for (const p of confirmed) {
      expect(verifyQuote(p.evidence!.quote, bakery)).toBe(true);
    }
  });

  it("returns false for a quote not in the request or any answer", () => {
    expect(verifyQuote("free delivery to the moon", bakery)).toBe(false);
  });

  it("normalise collapses whitespace, case, curly quotes and dashes", () => {
    expect(normalise("  Pre-order—CAKES  online!!  ")).toBe(
      "pre-order-cakes online"
    );
    expect(normalise("Customers   CAN\n pre-order")).toBe(
      "customers can pre-order"
    );
    expect(normalise("we’re open")).toBe("we're open");
  });
});

describe("reducer", () => {
  it("ANSWER_QUESTION with a real answer confirms the point with answer evidence and raises clarity", () => {
    let s = reducer(bakery, {
      type: "ADD_QUESTION",
      question: question("Q1", "P7"),
    });
    const before = s;
    s = reducer(s, {
      type: "ANSWER_QUESTION",
      questionId: "Q1",
      answer: "Yes, needed at launch",
      at: AT,
    });
    const p7 = s.points.find((p) => p.id === "P7")!;
    expect(p7.status).toBe("confirmed");
    expect(p7.evidence?.source).toBe("answer");
    expect(p7.evidence?.questionId).toBe("Q1");
    expect(s.clarity).toBeGreaterThan(before.clarity);
  });

  it("DONT_KNOW answer ('Not sure') leaves the point unchanged", () => {
    const before = reducer(bakery, {
      type: "ADD_QUESTION",
      question: question("Q1", "P7"),
    });
    const after = reducer(before, {
      type: "ANSWER_QUESTION",
      questionId: "Q1",
      answer: "Not sure",
      at: AT,
    });
    const p7 = after.points.find((p) => p.id === "P7")!;
    expect(p7.status).toBe("unclear");
    expect(p7.evidence).toBeNull();
    expect(diffBriefs(before, after, "P7").changed).toBe(false);
  });

  it("ASK_CLIENT sets on_hold, owner client and adds the question to clientQuestions", () => {
    let s = reducer(bakery, {
      type: "ADD_QUESTION",
      question: question("Q1", "P7", "Who handles payment?"),
    });
    s = reducer(s, { type: "ASK_CLIENT", questionId: "Q1" });
    const p7 = s.points.find((p) => p.id === "P7")!;
    expect(p7.status).toBe("on_hold");
    expect(p7.owner).toBe("client");
    expect(s.clientQuestions).toContain("Who handles payment?");
  });

  it("ASK_CLIENT caps clientQuestions at 7 and de-duplicates", () => {
    let s = bakery;
    const pointIds = ["P3", "P5", "P6", "P7", "P8", "P9", "P10", "P2", "P4"];
    pointIds.forEach((pid, i) => {
      s = reducer(s, {
        type: "ADD_QUESTION",
        question: question(`C${i}`, pid, `Client question ${i}?`),
      });
      s = reducer(s, { type: "ASK_CLIENT", questionId: `C${i}` });
    });
    expect(s.clientQuestions.length).toBeLessThanOrEqual(7);
    expect(new Set(s.clientQuestions).size).toBe(s.clientQuestions.length);

    let d = reducer(bakery, {
      type: "ADD_QUESTION",
      question: question("DA", "P8", "Same text?"),
    });
    d = reducer(d, {
      type: "ADD_QUESTION",
      question: question("DB", "P9", "Same text?"),
    });
    d = reducer(d, { type: "ASK_CLIENT", questionId: "DA" });
    d = reducer(d, { type: "ASK_CLIENT", questionId: "DB" });
    expect(d.clientQuestions.filter((t) => t === "Same text?")).toHaveLength(1);
  });

  it("EDIT_POINT sets editedByUser and does not change status", () => {
    const s = reducer(bakery, {
      type: "EDIT_POINT",
      pointId: "P3",
      text: "Opening hours on the homepage",
    });
    const p3 = s.points.find((p) => p.id === "P3")!;
    expect(p3.editedByUser).toBe(true);
    expect(p3.text).toBe("Opening hours on the homepage");
    expect(p3.status).toBe("unclear");
  });

  it("SET_STATUS 'confirmed' is ignored without valid evidence", () => {
    const s = reducer(bakery, {
      type: "SET_STATUS",
      pointId: "P3",
      status: "confirmed",
    });
    expect(s.points.find((p) => p.id === "P3")!.status).toBe("unclear");
  });

  it("caps follow_up additions at depth 2 per point", () => {
    let s = reducer(bakery, { type: "ADD_QUESTION", question: question("Q1", "P7") });
    let previous = "Q1";
    for (const id of ["F1", "F2", "F3"]) {
      s = reducer(s, { type: "ANSWER_QUESTION", questionId: previous, answer: "Maybe", at: AT });
      const before = s;
      s = reducer(s, {
        type: "ADD_QUESTION",
        question: { ...question(id, "P7"), type: "follow_up" },
      });
      if (id === "F3") expect(s).toBe(before);
      previous = id;
    }
    expect(followUpDepth(s.questions, "P7")).toBe(2);
    expect(s.points.find(p => p.id === "P7")?.status).toBe("on_hold");
  });
});
