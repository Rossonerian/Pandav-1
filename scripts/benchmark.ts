/**
 * Model benchmark script for BriefReady extraction.
 * Usage:
 *   AI_PROVIDER=mock npx tsx scripts/benchmark.ts
 *   AI_PROVIDER=openai AI_API_KEY=... BENCHMARK_MODELS=gpt-4o-mini,gpt-4o npx tsx scripts/benchmark.ts
 */
import fs from "node:fs";
import path from "node:path";
import { buildExtractPrompt } from "../src/ai/prompts/extract";
import { complete } from "../src/ai/provider";
import { mockProvider } from "../src/ai/mockProvider";
import { ExtractResponseSchema } from "../src/ai/schemas";
import type { Brief, Point } from "../src/engine/types";
import { normalise, verifyQuote } from "../src/engine/verify";

interface LabelFile {
  points: Array<{ text: string; kind?: string }>;
}

interface ModelMetrics {
  model: string;
  requestsRun: number;
  recallPct: number | null;
  invalidQuoteRatePct: number;
  schemaFailureRatePct: number;
  p50Ms: number;
  p95Ms: number;
  estCostPerReqUsd: number;
}

const COST_PER_1M_TOKENS_USD: Record<string, { in: number; out: number }> = {
  mock: { in: 0, out: 0 },
  "gpt-4o-mini": { in: 0.15, out: 0.6 },
  "gpt-4o": { in: 2.5, out: 10.0 },
  "claude-3-5-haiku-latest": { in: 0.8, out: 4.0 },
  "gemini-2.5-flash": { in: 0.15, out: 0.6 },
};

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil((p / 100) * sorted.length) - 1)
  );
  return Math.round(sorted[idx]);
}

function makeSyntheticBrief(request: string): Brief {
  return {
    version: 1,
    request,
    intake: { who: "", action: "", byWhen: "" },
    points: [],
    questions: [],
    clientQuestions: [],
    team: [],
    tasks: [],
    clarity: 0,
    readback: { status: "draft", corrections: [] },
    createdAt: "",
    updatedAt: "",
  };
}

function countInvalidQuotes(points: Point[], request: string): number {
  const brief = makeSyntheticBrief(request);
  let invalid = 0;
  for (const pt of points) {
    if (pt.evidence?.quote && !verifyQuote(pt.evidence.quote, brief)) {
      invalid += 1;
    }
  }
  return invalid;
}

function computeRecall(extracted: Point[], label: LabelFile): number {
  if (label.points.length === 0) return 1;
  const normExtracted = extracted.map((p) => normalise(p.text));
  let matched = 0;
  for (const target of label.points) {
    const normTarget = normalise(target.text);
    const words = normTarget.split(" ").filter((w) => w.length > 3);
    const hit = normExtracted.some(
      (cand) =>
        cand.includes(normTarget) ||
        normTarget.includes(cand) ||
        (words.length > 0 &&
          words.filter((w) => cand.includes(w)).length >=
            Math.ceil(words.length * 0.5))
    );
    if (hit) matched += 1;
  }
  return matched / label.points.length;
}

async function runModel(model: string): Promise<ModelMetrics> {
  const reqDir = path.resolve("fixtures/requests");
  const labelDir = path.resolve("fixtures/labels");
  const files = fs
    .readdirSync(reqDir)
    .filter((f) => f.endsWith(".txt"))
    .sort();

  const latencies: number[] = [];
  let totalPoints = 0;
  let invalidQuotes = 0;
  let schemaFailures = 0;
  const recalls: number[] = [];
  let totalChars = 0;

  for (const file of files) {
    const request = fs.readFileSync(path.join(reqDir, file), "utf8");
    totalChars += request.length;
    const start = performance.now();

    try {
      let result;
      if (model === "mock") {
        result = await mockProvider.extract({ request });
      } else {
        process.env.AI_MODEL = model;
        const prompt = buildExtractPrompt(request);
        result = await complete({
          ...prompt,
          schema: ExtractResponseSchema,
        });
      }

      latencies.push(performance.now() - start);
      totalPoints += result.points.length;
      invalidQuotes += countInvalidQuotes(result.points, request);

      const labelPath = path.join(labelDir, file.replace(/\.txt$/, ".json"));
      if (fs.existsSync(labelPath)) {
        const label = JSON.parse(
          fs.readFileSync(labelPath, "utf8")
        ) as LabelFile;
        recalls.push(computeRecall(result.points, label));
      }
    } catch {
      latencies.push(performance.now() - start);
      schemaFailures += 1;
    }
  }

  latencies.sort((a, b) => a - b);
  const pricing = COST_PER_1M_TOKENS_USD[model] ?? { in: 0, out: 0 };
  const avgTokensIn = files.length ? (totalChars / files.length / 4) + 450 : 0;
  const avgTokensOut = 500;
  const estCostPerReqUsd =
    (avgTokensIn * pricing.in + avgTokensOut * pricing.out) / 1_000_000;

  return {
    model,
    requestsRun: files.length,
    recallPct:
      recalls.length > 0
        ? Math.round((recalls.reduce((a, b) => a + b, 0) / recalls.length) * 1000) / 10
        : null,
    invalidQuoteRatePct:
      totalPoints > 0
        ? Math.round((invalidQuotes / totalPoints) * 1000) / 10
        : 0,
    schemaFailureRatePct:
      files.length > 0
        ? Math.round((schemaFailures / files.length) * 1000) / 10
        : 0,
    p50Ms: percentile(latencies, 50),
    p95Ms: percentile(latencies, 95),
    estCostPerReqUsd: Math.round(estCostPerReqUsd * 100000) / 100000,
  };
}

async function main() {
  const envModels = process.env.BENCHMARK_MODELS
    ? process.env.BENCHMARK_MODELS.split(",").map((m) => m.trim()).filter(Boolean)
    : [];
  const models =
    envModels.length > 0
      ? envModels
      : process.env.AI_PROVIDER && process.env.AI_PROVIDER !== "mock" && process.env.AI_MODEL
        ? [process.env.AI_MODEL]
        : ["mock"];

  const results: ModelMetrics[] = [];
  for (const m of models) {
    results.push(await runModel(m));
  }

  console.log("| Model | Requests | Recall | Invalid Quote % | Schema Failure % | p50 (ms) | p95 (ms) | Est. Cost / Req |");
  console.log("|---|---:|---:|---:|---:|---:|---:|---:|");
  for (const r of results) {
    console.log(
      `| ${r.model} | ${r.requestsRun} | ${r.recallPct !== null ? `${r.recallPct}%` : "N/A (no labels)"} | ${r.invalidQuoteRatePct}% | ${r.schemaFailureRatePct}% | ${r.p50Ms} | ${r.p95Ms} | $${r.estCostPerReqUsd.toFixed(5)} |`
    );
  }
}

main().catch((err) => {
  console.error("Benchmark failed:", err instanceof Error ? err.message : "unknown error");
  process.exit(1);
});
