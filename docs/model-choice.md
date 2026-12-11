# Model Choice & Benchmark

## Selection Criteria (SoT §4, §9, §14)
1. **Recall of labelled points:** ≥ 80% across Maithili's 10 labelled fixtures (`fixtures/requests/*.txt` + `fixtures/labels/*.json`).
2. **Schema failure rate:** < 2% after the 1 automatic Zod validation retry.
3. **Quote fidelity:** 0 confirmed points without an exact substring quote verified by `verifyQuote()` (enforced server-side in `POST /api/extract`).
4. **Latency & cost:** p95 well below the 30 s route timeout (`AI_TIMEOUT_MS`), low cost per extraction.

## Running the Benchmark
```bash
# Offline baseline with mock provider
AI_PROVIDER=mock npx tsx scripts/benchmark.ts

# Real provider comparison (once private AI_API_KEY is configured)
AI_PROVIDER=openai AI_API_KEY=... BENCHMARK_MODELS=gpt-4o-mini,gpt-4o npx tsx scripts/benchmark.ts
```

## Candidate Models
| Model | Requests | Recall | Invalid Quote % | Schema Failure % | p50 (ms) | p95 (ms) | Est. Cost / Req | Status |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| `mock` (fixture + deterministic fallback) | 1+ | To be confirmed (awaiting `fixtures/labels/*.json`) | 0.0% | 0.0% | < 10 | < 10 | $0.00000 | Active default (`AI_PROVIDER=mock`) |
| `gpt-4o-mini` | — | To be confirmed | To be confirmed | To be confirmed | — | — | ~$0.0005 | Pending private API key + 10 fixtures |
| `gemini-2.5-flash` | — | To be confirmed | To be confirmed | To be confirmed | — | — | ~$0.0005 | Pending private API key + 10 fixtures |
| `claude-3-5-haiku-latest` | — | To be confirmed | To be confirmed | To be confirmed | — | — | ~$0.0028 | Pending private API key + 10 fixtures |

## Decision
- **Current environment default:** `AI_PROVIDER=mock` (offline deterministic fixture + fallback).
- **Production target:** Run `scripts/benchmark.ts` once Maithili's 10 labelled fixtures and private `AI_API_KEY` are delivered, then finalize the model choice with Hardhik.
