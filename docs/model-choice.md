# Model Choice & Benchmark

## Evaluation Criteria (`SOURCE_OF_TRUTH.md` §14 & Arnav Plan Task 7)
- **Labelled point recall:** >= 80%
- **Schema failure rate (after 1 retry):** < 2%
- **Unverified confirmed quotes:** 0% (enforced deterministically by `/api/extract` via `src/engine/verify.ts`)
- **Latency:** < 30s hard timeout per call (`AI_TIMEOUT_MS=30000`)

## Benchmark Script
Run against Maithili's labelled fixtures using:
```bash
pnpm exec tsx scripts/benchmark.ts
```
Without `AI_API_KEY`, the benchmark runs against `AI_PROVIDER=mock` (`fixtures/requests/` + `fixtures/mockBriefs/`).

## Candidate Models
| Provider | Model | Est. Cost / Req | Status |
|---|---|---|---|
| `mock` | `mock-fixture-v1` | \$0.000000 | Active for CI, UI dev, and offline tests |
| `openai` | `gpt-4o-mini` | ~\$0.000660 | To be benchmarked with live key |
| `anthropic` | `claude-3-5-haiku-latest` | ~\$0.004160 | To be benchmarked with live key |
| `gemini` | `gemini-2.5-flash` | ~\$0.000660 | To be benchmarked with live key |

## Current Decision
- **Local / CI / Preview default:** `AI_PROVIDER=mock`
- **Production / Staging choice:** To be confirmed after running `scripts/benchmark.ts` on Maithili's 10 labelled fixtures with live API keys and signing off with Hardhik.
