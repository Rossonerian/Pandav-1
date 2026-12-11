# BriefReady

BriefReady turns a client request into a project brief that a builder and client can review together. Paste the request, compare each requirement with its source, and answer one question at a time. Queue unknowns for the client, review Lock/Flex decisions, then split eligible work and download the handoff files.

**Try the sample** at [localhost:3000/intake](http://localhost:3000/intake) after starting the app. Choose **Use the sample request** to explore the bakery brief without entering client data.

## Setup

Use Node.js 22+ and pnpm 10.6.5, pinned in [package.json](./package.json). Enable Corepack if you use it to manage pnpm.

```bash
pnpm install --frozen-lockfile
cp .env.example .env.local
pnpm dev
```

The default `AI_PROVIDER=mock` uses local responses without an AI key. Installing dependencies and building the app can require network access, including for Google Fonts.

## Architecture

The AI provider extracts candidate points and phrases questions. The TypeScript engine verifies evidence, chooses the next question, and determines which work can proceed. The screens use the same rules through a shared store.

```mermaid
flowchart LR
  UI[Workspace screens] --> Store[React brief store]
  Store --> Engine[Pure TypeScript engine]
  Store <--> Local[(Browser storage)]
  UI --> Routes[Next.js routes]
  Routes --> Provider[Mock or live AI provider]
  Routes --> Engine
  Engine --> Decisions[Interview, tasks and exports]
```

| Module | Responsibility |
|---|---|
| [Contract](./src/engine/types.ts) | Defines the frozen v1 brief. [Zod schemas](./src/engine/schemas.ts) validate records and [route schemas](./src/engine/api.ts) validate messages. |
| [Evidence](./src/engine/verify.ts) | Keeps the original request intact. Checks quotes against the declared request or recorded answer, including the point, question and recipient. Flags vague terms and suspicious matches for review. |
| [State transitions](./src/engine/reducer.ts) | Applies edits, answers, corrections and approvals. Rejects stale results tied to an older snapshot. Material changes return the readback to draft. |
| [Interview](./src/engine/rank.ts) | Ranks open points, fills [checklist gaps](./src/engine/checklist.ts) and maintains up to seven [client questions](./src/engine/clientQuestions.ts) per round. Nothing is sent automatically. |
| [Work planning](./src/engine/tasks.ts) | Checks task references and owners, propagates prerequisite holds and calculates weekly workloads from supplied estimates. |
| [Store](./src/engine/store/BriefProvider.tsx) | Connects React to the engine, restores saved briefs and pauses unsafe writes when storage is damaged or another tab changes it. |
| [Exports](./src/engine/exports/) | Produces review documents, checks prompt eligibility and keeps the private backup separate. |

The [Next.js routes](./src/app/api/) handle extraction, questions, follow-ups, team splits and health checks. The extraction route runs `verifyPoints` before returning results. [Middleware](./src/middleware.ts) handles security headers, request limits and rate limiting. Pure engine code runs in Node and the browser without importing the UI or [AI provider](./src/ai/provider.ts).

### When can work begin?

**Interview completion, task eligibility and approval are separate decisions.** For example, four confirmed musts and one missing must give 80% clarity. The interview can stop. If the missing point identifies who supplies gallery photos, the gallery task stays on hold. Changing that missing point to unclear resumes the interview at the same score.

- **Clarity** divides confirmed weight by total weight, including missing and held points. Must, should and nice weigh 3, 2 and 1. Automatic stopping requires at least 80% clarity and no unclear must.
- **Question order** uses priority weight × (1 + direct dependents) × 1.5 for vague points. Other points use a multiplier of 1. Ties favor cut or Lock/Flex questions, then the original order.
- **Task readiness** requires supported, in-scope work, a decided mode and resolved prerequisites. Exclusions never become work. Missing effort estimates leave capacity unverified. A known overload remains visible.
- **Agent handoff** requires current readback approval and at least one eligible point. A correction reopens review. Downloading a file does not record delivery.

### Using the engine

Call `inspect` to get decisions from one rechecked snapshot. Use `tryApplyAction` for writes that need a diagnostic, or `reducer` for the React dispatch flow.

```ts
import { inspect, type Brief } from "@/engine"

function nextQuestionTarget(brief: Brief) {
  const result = inspect(brief)
  if (!result.ok || result.interview.outcome !== "continue") return null
  return result.interview.pointId
}
```

See the [engine integration guide](./docs/engine.md) for action timing, stale responses, estimates and recovery. The [team specification](./SOURCE_OF_TRUTH.md) defines the v1 contract and approval process.

## Downloads

| File | Contents |
|---|---|
| `BRIEF.md` | Locked and flexible decisions, exclusions and open questions |
| `CONTEXT.md` | Project goal, point IDs, scope, constraints and unresolved decisions |
| `PLAN_PROMPT.md` | Approved instructions for eligible work only. Copy and download are disabled while blocked. |
| `CLIENT_QUESTIONS.txt` | Up to seven ranked, deduplicated questions for manual sharing |
| `brief.json` | Private v1 recovery copy, including the original request and recorded answers |

Review files before sharing. **Download shareable files** skips blocked prompts and excludes `brief.json`.

## Verification

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

At [ab6085a](https://github.com/Rossonerian/Pandav-1/commit/ab6085a8014c3fd3b87518511a70995a22ce097a), all 192 tests in 23 files passed locally, along with typechecking, lint and the production build. With the mock provider, local HTTP checks covered five workspace screens and all five routes, including rejection of an 8,001-character request. Live-provider staging and deployment remain separate checks.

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

## Deployment

Vercel uses `main` for production, `staging` for staging and pull requests for previews. [GitHub Actions](./.github/workflows/ci.yml) runs checks on pull requests and pushes to `main` or `staging`. See the [release and rollback guide](./docs/release.md).

## AI disclosure and limitations

- OpenAI Codex assisted with the engine implementation and tests. The runtime provider and model are configured separately through `AI_PROVIDER` and `AI_MODEL`. See [model selection](./docs/model-choice.md) and [versioned prompts](./src/ai/prompts/).
- The extraction request is limited to 8,000 characters. The follow-up route accepts answers up to 2,000 characters. Treat request text as untrusted data and keep it out of logs and analytics.
- A matching quote establishes where words came from. Human review checks what they mean. Numeric fragments, negation and instruction-like text can be difficult to detect automatically.
- The browser stores v1 briefs in a local v2 collection. There is no server database or multi-user sync. Other users of the same browser profile may see saved data. Cross-tab conflict detection is best effort.
- Task estimates stay outside the v1 contract. Pass reviewed hours by task ID when checking capacity. The app cannot infer effort from a title.
