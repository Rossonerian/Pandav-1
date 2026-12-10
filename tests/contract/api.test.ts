// @vitest-environment node
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import bakeryJson from "../../fixtures/mockBriefs/bakery.json";
import type { Brief, Question } from "@/engine/types";
import { POST as questionPOST } from "@/app/api/question/route";
import { POST as followupPOST } from "@/app/api/followup/route";
import {
  QuestionResponseSchema,
  FollowupResponseSchema,
  ApiErrorSchema,
} from "@/ai/schemas";

const bakery = bakeryJson as unknown as Brief;
const p7 = bakery.points.find((p) => p.id === "P7")!;

const savedProvider = process.env.AI_PROVIDER;

beforeAll(() => {
  process.env.AI_PROVIDER = "mock";
});

afterAll(() => {
  if (savedProvider === undefined) delete process.env.AI_PROVIDER;
  else process.env.AI_PROVIDER = savedProvider;
});

function post(url: string, body: BodyInit): Request {
  return new Request(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  });
}

function questionBody(request: string) {
  return JSON.stringify({
    point: p7,
    context: { request, answered: [] },
  });
}

const followQuestion: Question = {
  id: "Q1",
  pointId: "P7",
  type: "pin_down",
  text: "Pickup or delivery?",
  why: "test",
  quickReplies: ["Pickup", "Delivery"],
  askedTo: "me",
};

describe("POST /api/question", () => {
  it("valid input returns 200 and a response matching QuestionResponseSchema", async () => {
    const res = await questionPOST(
      post("http://localhost/api/question", questionBody(bakery.request))
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    const parsed = QuestionResponseSchema.parse(json);
    expect(parsed.quickReplies.length).toBeGreaterThanOrEqual(2);
    expect(parsed.quickReplies.length).toBeLessThanOrEqual(4);
  });

  it("invalid JSON returns 400 BAD_INPUT", async () => {
    const res = await questionPOST(
      post("http://localhost/api/question", "{not json")
    );
    expect(res.status).toBe(400);
    const json = ApiErrorSchema.parse(await res.json());
    expect(json.error.code).toBe("BAD_INPUT");
  });

  it("request text over 8000 chars returns 400 BAD_INPUT", async () => {
    const res = await questionPOST(
      post(
        "http://localhost/api/question",
        questionBody("a".repeat(8001))
      )
    );
    expect(res.status).toBe(400);
    const json = ApiErrorSchema.parse(await res.json());
    expect(json.error.code).toBe("BAD_INPUT");
  });

  it("request text of exactly 8000 chars is accepted", async () => {
    const res = await questionPOST(
      post("http://localhost/api/question", questionBody("a".repeat(8000)))
    );
    expect(res.status).toBe(200);
  });

  it("does not log request text", async () => {
    const marker = "ZZ-PRIVATE-MARKER-4471";
    const spies = (["log", "info", "warn", "error", "debug"] as const).map(
      (m) => vi.spyOn(console, m).mockImplementation(() => {})
    );
    try {
      await questionPOST(
        post(
          "http://localhost/api/question",
          questionBody(`${bakery.request} ${marker}`)
        )
      );
      for (const spy of spies) {
        for (const call of spy.mock.calls) {
          expect(JSON.stringify(call)).not.toContain(marker);
        }
      }
    } finally {
      spies.forEach((s) => s.mockRestore());
    }
  });
});

describe("POST /api/followup", () => {
  it("valid input returns 200 and a response matching FollowupResponseSchema", async () => {
    const res = await followupPOST(
      post(
        "http://localhost/api/followup",
        JSON.stringify({
          question: followQuestion,
          answer: "maybe, it depends on the day",
        })
      )
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    FollowupResponseSchema.parse(json);
  });

  it("invalid JSON returns 400 BAD_INPUT", async () => {
    const res = await followupPOST(
      post("http://localhost/api/followup", "{not json")
    );
    expect(res.status).toBe(400);
    const json = ApiErrorSchema.parse(await res.json());
    expect(json.error.code).toBe("BAD_INPUT");
  });

  it("answer over 2000 chars returns 400 BAD_INPUT", async () => {
    const res = await followupPOST(
      post(
        "http://localhost/api/followup",
        JSON.stringify({
          question: followQuestion,
          answer: "a".repeat(2001),
        })
      )
    );
    expect(res.status).toBe(400);
    const json = ApiErrorSchema.parse(await res.json());
    expect(json.error.code).toBe("BAD_INPUT");
  });
});
