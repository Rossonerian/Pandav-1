# BriefReady

BriefReady turns a raw client request into an evidence-backed project brief. Every confirmed requirement is backed by a verbatim quote verified in code, ambiguous words are flagged, and an interactive interview resolves open questions before generating a brief, checklist, client read-back, and team task split.

## Setup

### Prerequisites
- Node.js 22+
- pnpm 10+ (`corepack enable`)

### Local Development
```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

With `AI_PROVIDER=mock` (the default in `.env.example`), the entire app and test suite run offline using deterministic fixture responses.

### Verification Commands
```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

## Environment Variables

See [`.env.example`](./.env.example) for the complete template. Never commit `.env.local` or any secret.

| Variable | Scope | Purpose |
|---|---|---|
| `AI_PROVIDER` | server | `mock`, `openai`, `anthropic`, or `gemini` |
| `AI_API_KEY` | server (secret) | Provider API key |
| `AI_MODEL` | server | Model identifier chosen by benchmark |
| `AI_TIMEOUT_MS` | server | Per-call timeout in ms (default `30000`) |
| `UPSTASH_REDIS_REST_URL` | server (secret) | Upstash Redis REST URL for rate limiting |
| `UPSTASH_REDIS_REST_TOKEN` | server (secret) | Upstash Redis REST token |
| `RATE_LIMIT_PER_MIN` | server | Requests per IP per minute on `/api/*` (default `20`) |
| `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN` | server / client | Sentry error reporting DSN |
| `SENTRY_AUTH_TOKEN` | CI (secret) | Source map upload token |
| `NEXT_PUBLIC_APP_URL` | client | Canonical deployment URL |
| `NEXT_PUBLIC_APP_ENV` | client | `development`, `preview`, or `production` |

## Architecture

- **`src/engine/`**: Pure domain types, quote verification (`verify.ts`), ranking, clarity scoring, exports, and browser `localStorage` store. Never imports from `app/`, `components/`, or `ai/`.
- **`src/ai/`**: Swappable `AiProvider` interface (`provider.ts`), deterministic offline mock (`mockProvider.ts`), versioned prompts (`prompts/`), Zod schemas (`schemas.ts`), and Sentry PII scrubber (`scrub.ts`).
- **`src/app/api/`**: Next.js App Router endpoints (`/api/extract`, `/api/question`, `/api/followup`, `/api/team-split`, `/api/health`). All AI responses are Zod-validated, retried once on schema failure, and quote-verified before returning.
- **`src/middleware.ts`**: Enforces security headers (`CSP`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Content-Type-Options`), API body-size limits (64 KB), and per-IP rate limiting (Upstash Redis with in-memory fallback).

## Deployment

- **Hosting:** Vercel (`main` = production, `staging` = staging, PRs = preview).
- **CI/CD:** GitHub Actions (`.github/workflows/ci.yml`) runs `typecheck`, `lint`, `tests/unit`, `tests/contract`, `build`, and `gitleaks` secret scanning on every push/PR.
- **Releases & Rollback:** See [`docs/release.md`](./docs/release.md).

## AI Disclosure

- **Provider & Model:** Configurable via `AI_PROVIDER` / `AI_MODEL` (defaults to `mock` offline; production model selection documented in [`docs/model-choice.md`](./docs/model-choice.md)).
- **Prompt Versions:** All prompts in `src/ai/prompts/` are versioned with `PROMPT_VERSION = "1.0.0"`.
- **Guardrails & Limits:**
  - Client requests are delimited as passive data (`<client_request_data>`) with explicit anti-injection instructions.
  - Every `confirmed` point must pass deterministic substring quote verification in `src/engine/verify.ts`; unverified quotes are stripped and downgraded to `unclear`.
  - No client request text or interview answers are logged or sent to analytics/error reporting (`scrubSentryEvent`).
  - Inputs are capped at 8,000 characters for requests and 2,000 characters for answers.

## Known Limitations

- Real AI benchmarking and live Sentry/Upstash/Vercel environment provisioning require team secrets (`AI_API_KEY`, `UPSTASH_REDIS_REST_*`, `SENTRY_*`).
- Client-side persistence uses browser `localStorage` with no server-side database or multi-user sync.
