# BriefReady

BriefReady turns a raw client request into an evidence-backed project brief. Every confirmed point is backed by an exact, code-verified quote from the request or recorded answers; anything unstated is marked **To be confirmed**.

## Setup
```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Run checks:
```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

## Environment Variables
See [.env.example](.env.example) and `SOURCE_OF_TRUTH.md` §11:
- `AI_PROVIDER`: `mock` (default, offline deterministic) or `openai` / `anthropic` / `gemini`
- `AI_API_KEY`, `AI_MODEL`, `AI_TIMEOUT_MS` (default `30000`)
- `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `RATE_LIMIT_PER_MIN` (default `20`)
- `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN`
- `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_APP_ENV`

## Architecture
- `src/engine/`: Pure TypeScript domain logic, quote verification (`verify.ts`), ranking (`rank.ts`), clarity scoring (`clarity.ts`), reducer, and exports. Never imports from `app/`, `components/`, or `ai/`.
- `src/ai/`: Provider abstraction (`provider.ts`), deterministic mock (`mockProvider.ts`), versioned prompts (`prompts/`), and Zod schemas (`schemas.ts`).
- `src/app/api/`: Zod-validated `POST` routes (`/api/extract`, `/api/question`, `/api/followup`, `/api/team-split`) and `GET /api/health`.
- `src/middleware.ts`: Rate limiting (Upstash Redis with in-memory fallback), 64 KB body-size limit on `/api/*`, and security headers (CSP, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).

## Deployment
- Hosted on Vercel with three environments: PR previews, `staging`, and `main` (production).
- CI runs in `.github/workflows/ci.yml`: typecheck, lint, unit & contract tests, production build (`AI_PROVIDER=mock`), `/api/health` smoke check, and Gitleaks secret scanning.
- See [docs/release.md](docs/release.md) for the release and rollback runbook.

## AI Disclosure
- **Model:** Configurable via `AI_MODEL` behind `src/ai/provider.ts`; runs offline on `AI_PROVIDER=mock` by default. See [docs/model-choice.md](docs/model-choice.md) for benchmark methodology.
- **Prompt version:** `v1.0.0` (`PROMPT_VERSION` in `src/ai/prompts/`).
- **Guardrails & Limits:**
  - Client requests are wrapped in `<client_request>` data delimiters with explicit prompt-injection instructions.
  - All AI outputs are validated with Zod (1 automatic retry on schema failure, exponential backoff on 429/5xx, 30 s timeout).
  - `POST /api/extract` runs server-side quote verification (`verifyQuote`) before returning; unverified quotes have `evidence` cleared and cannot be `confirmed`.
  - No client request text or answers are stored in a database or sent to logs or Sentry (`beforeSendScrubber` in `src/lib/sentry.ts`).

## Known Limitations
- Production real-AI benchmark metrics in `docs/model-choice.md` await final labelled fixtures and private API keys.
- Live Upstash Redis and Sentry alert rules require environment secrets configured in Vercel.
