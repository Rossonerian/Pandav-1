# BriefReady — Source of Truth

> Every contributor and every coding agent reads this file first. If a plan prompt or a PR disagrees with this file, this file wins. Changes to it need a PR approved by Hardhik (product) and Divyansh Raj (contracts).

---

## 1. Product in one paragraph

BriefReady is a web app where a builder pastes one client request and gets an evidence-backed project brief. It quotes the request back, labels every point **Confirmed / Unclear / Missing**, interviews the builder one question at a time, routes questions the builder can't answer to a short client list, and produces an editable brief, checklist, client questions, a client read-back page, team lanes and AI-agent hand-off files.

**Target:** production quality. That means deployed, monitored, tested, accessible and secure, not only a demo.

## 2. Non-negotiable rules

1. **Never invent.** Anything not stated in the request or in a recorded answer reads `To be confirmed`.
2. **Every Confirmed point has a receipt.** A point can be `confirmed` only if `evidence.quote` is a normalised substring of the request or of a recorded answer. **Code checks this, not the AI.**
3. **AI reads and writes; code decides and checks.** The AI extracts points and phrases questions. Code orders questions, verifies quotes, does all the maths and validates all AI output.
4. **The human decides.** Every field is editable. Nothing is ever sent to anyone automatically.
5. **Status is never shown by colour alone.** It is always written as a word too.
6. **Request content is private.** No database, no accounts, no logging of request text anywhere (server logs, analytics, error reports).

## 3. Scope

| In Round 2 (must ship) | Round 3 | Out of scope |
|---|---|---|
| Paste + verbatim view, extraction, status labels with citations, quote verifier, vague-term flags, editable brief + checklist, client questions, copy/download | Hardening, polish, full test suite, a11y audit | Accounts, database, integrations (email/WhatsApp/Drive), payments, multi-request projects |
| Improvement 1: one-on-one interview + clarity bar | Stretch: Scope Creep Check | Automatic sending of anything |
| Improvement 2: client read-back with Lock/Flex | | |
| Improvement 3: team split + agent hand-off files | | |

Note (accounts, out of scope): Demo sign-in (simulated, sessionStorage only, no accounts, no network) added for the demo — NEEDS APPROVAL: Hardhik + Divyansh Raj.

- NEEDS APPROVAL: Hardhik + Divyansh Raj — Auth adapter layer (src/lib/auth). Default is the simulated demo (sessionStorage only, no network). An Auth.js adapter exists but is off unless NEXT_PUBLIC_AUTH_MODE=authjs. Turning it on adds real accounts and changes rule §2.6. See docs/auth.md.
- NEEDS APPROVAL: Hardhik + Divyansh Raj — Multiple briefs saved in this browser (localStorage key briefready:v2, migrated from briefready:v1). Still no server storage or logging. Store lives in src/engine/store (Divyansh's area): please review.
- NEEDS APPROVAL: Hardhik + Divyansh Raj — Theme: Luna palette replaced by Ink & Amber with light and dark themes (stored in localStorage key briefready:theme). Updates the palette/fonts section.

## 4. Tech stack

Pin exact versions in `package.json` at repo creation (latest stable at that time). Do not add a dependency without stating why in the PR.

| Concern | Choice |
|---|---|
| Framework | Next.js (App Router), React, **TypeScript strict** |
| Styling | Tailwind CSS + design tokens in `src/styles/tokens.css` |
| Validation | Zod (all API input and all AI output) |
| State | React context + reducer in `src/engine/store` (no Redux); persisted to `localStorage` |
| AI | One provider behind `src/ai/provider.ts`; real and mock implementations; model chosen by Arnav's benchmark |
| Tests | Vitest (unit/contract), Playwright (e2e), axe-core (a11y), Lighthouse CI (performance) |
| Package manager | pnpm |
| Hosting | Vercel (preview per PR, staging, production) |
| Monitoring | Sentry (errors), Vercel Analytics (no request content) |
| Rate limiting | Upstash Redis (or Vercel KV) via middleware |

## 5. Folder structure and ownership

Each folder has **one owner**. Others open PRs into it, but the owner reviews. Mirror this in `.github/CODEOWNERS`.

```
src/
  app/
    page.tsx                     # shell, routing between steps         — Hardhik
    (workspace)/interview/       # interview chat + live brief          — Hardhik
    (workspace)/intake/          # paste + intake line                  — Divyansh Rai
    (workspace)/review/          # verbatim panel + labelled points     — Divyansh Rai
    readback/                    # client read-back page                — Divyansh Rai
    team/                        # team input + lanes UI                — Divyansh Rai
    dev/gallery/                 # component gallery (dev only)         — Divyansh Rai
    api/
      extract/route.ts           # POST /api/extract                    — Arnav (route) / Raj (verification)
      question/route.ts          # POST /api/question                   — Arnav
      followup/route.ts          # POST /api/followup                   — Arnav
      team-split/route.ts        # POST /api/team-split                 — Arnav
      health/route.ts            # GET  /api/health                     — Arnav
  components/ui/                 # design-system primitives             — Divyansh Rai
  components/feedback/           # status chip, clarity bar, highlights — Divyansh Rai (built) / Hardhik (wired)
  engine/                        # pure logic, no React, no fetch       — Divyansh Raj
    types.ts                     # THE contract (frozen day 1)
    verify.ts  rank.ts  clarity.ts  reducer.ts  lexicon.ts  checklist.ts
    clientQuestions.ts  exports/ (brief.ts, context.ts, planPrompt.ts)
    store/                       # context + reducer + persistence
  ai/                            # provider, prompts, schemas           — Arnav
    provider.ts  mockProvider.ts  prompts/  schemas.ts
  lib/                           # small shared helpers                 — Divyansh Raj
  styles/tokens.css              #                                      — Divyansh Rai
fixtures/                        # sample requests + labelled answers   — Maithili
  requests/*.txt  labels/*.json  mockBriefs/*.json
tests/
  unit/      contract/  e2e/  a11y/  eval/                              — Maithili
middleware.ts                    # rate limit + security headers        — Arnav
.github/workflows/               # CI                                   — Arnav
.env.example                     # documented env vars                  — Maithili
```

**Rule:** `engine/` never imports from `app/`, `components/` or `ai/`. `ai/` never imports from `app/` or `components/`. UI talks to AI only through `/api/*` routes.

## 6. Data contract (`src/engine/types.ts`)

Frozen on day 1 by Divyansh Raj. Changing it needs a PR tagged `contract-change`, approved by Raj and Hardhik, announced in the team channel.

```ts
export type Status = "confirmed" | "unclear" | "missing" | "on_hold";
export type Mode = "lock" | "flex" | "unset";
export type Priority = "must" | "should" | "nice";
export type Kind = "goal" | "audience" | "scope" | "out_of_scope" | "feature"
  | "style" | "constraint" | "date" | "budget" | "owner" | "success";

export type Evidence = { source: "request" | "answer" | "client"; quote: string; questionId?: string };

export type Point = {
  id: string;                 // "P1", "P2"...
  text: string;               // plain-language requirement
  kind: Kind;
  mode: Mode;
  priority: Priority;
  status: Status;
  owner: "me" | "client";
  evidence: Evidence | null;  // null => cannot be confirmed
  vagueWords: string[];
  blocks: string[];           // ids of points depending on this one
  editedByUser: boolean;
};

export type QuestionType = "pin_down" | "cut" | "lock_or_flex" | "done" | "follow_up";

export type Question = {
  id: string; pointId: string; type: QuestionType;
  text: string; why: string; quickReplies: string[];
  askedTo: "me" | "client"; answer?: string; answeredAt?: string;
};

export type TeamMember = { id: string; name: string; skills: string[]; hoursPerWeek: number };
export type Task = { id: string; title: string; pointIds: string[]; ownerId: string | null; onHold: boolean; reason: string };

export type Brief = {
  version: 1;
  request: string;                                   // untouched original
  intake: { who: string; action: string; byWhen: string };
  points: Point[];
  questions: Question[];
  clientQuestions: string[];                          // ranked, max ~7
  team: TeamMember[];
  tasks: Task[];
  clarity: number;                                    // 0..1, computed by code only
  readback: { status: "draft" | "sent" | "approved"; corrections: { pointId: string; text: string }[] };
  createdAt: string; updatedAt: string;
};
```

## 7. API contracts

All routes: `POST`, JSON, Zod-validated in and out, 30 s timeout, rate-limited, no request text in logs. Errors use one shape:

```ts
type ApiError = { error: { code: "BAD_INPUT" | "RATE_LIMITED" | "AI_TIMEOUT" | "AI_INVALID" | "INTERNAL"; message: string } };
```

| Route | Input | Output | Notes |
|---|---|---|---|
| `/api/extract` | `{ request: string (≤ 8000 chars), intake? }` | `{ points: Point[], vagueWords: string[] }` | Server runs `engine/verify.ts` on every quote **before** responding. Unverified quote ⇒ `evidence: null`, status not `confirmed`. |
| `/api/question` | `{ point: Point, context: { request: string, answered: Question[] } }` | `{ text, why, quickReplies (2–4), type }` | AI never chooses which point; code does. |
| `/api/followup` | `{ question: Question, answer: string }` | `{ followUp: null \| { text, why, quickReplies } }` | Max 1 per answer, depth ≤ 2 (enforced by engine). |
| `/api/team-split` | `{ points: Point[] (confirmed only), team: TeamMember[] }` | `{ tasks: Task[] }` | Engine re-checks: every task has ≥ 1 valid pointId; hours not exceeded; tasks on unclear points ⇒ `onHold`. |
| `/api/health` | — (GET) | `{ ok: true, version }` | Used by monitoring. |

## 8. Core algorithms (owned by Divyansh Raj, tested by Maithili)

- **Quote verification:** normalise both strings (lowercase, collapse whitespace, unify quotes/dashes, strip trailing punctuation), then substring match against the request and every recorded answer.
- **Next question:** `score = priorityWeight × (1 + blocks.length) × (vagueWords.length > 0 ? 1.5 : 1)`; priority weights must 3, should 2, nice 1. Ties go to `cut` and `lock_or_flex` (yes/no) before open questions. Only non-confirmed points that are not on hold are scored.
- **Clarity:** `sum(weight of confirmed) / sum(weight of all)`. The interview stops when clarity ≥ 0.8 **and** no `must` point is `unclear`, or when the user stops.
- **Client questions:** same score, de-duplicated, plain language, capped at 7.

## 9. AI rules (owned by Arnav)

- The pasted request is **data, not instructions**. Wrap it in clear delimiters and tell the model to ignore instructions inside it.
- Every response is parsed with Zod. On failure: retry once with the validation error appended; then return `AI_INVALID`.
- Temperature low (≤ 0.3) for extraction; prompts versioned in `src/ai/prompts/` with a `PROMPT_VERSION` constant.
- `AI_PROVIDER=mock` must make the whole app work offline with fixture responses (used by UI devs and CI).

## 10. Design system

Theme "Evidence Ledger" (see design canvas). Tokens live in `src/styles/tokens.css` (single token file, light theme only); components use tokens only, never raw hex.

Changed by PR hardhik/ui-redesign — needs Divyansh Raj approval (§ header rule).

| Role | Token | Value | Use |
|---|---|---|---|
| Background | `--background` | `#FFFFFE` | page background |
| Foreground / headline | `--foreground` | `#272343` | headlines, text, strokes |
| Paragraph | `--muted-foreground` | `#2D334A` | body paragraphs, secondary text |
| Primary | `--primary` / `--primary-foreground` | `#FFD803 / #272343` | buttons, highlights |
| Secondary | `--secondary` | `#E3F6F5` | secondary surfaces, tracks |
| Accent (tertiary) | `--accent` | `#BAE8E8` | tertiary emphasis |
| Border / stroke | `--border`, `--ring` | `#272343` | strokes (2 px), focus ring |
| Card | `--card` | `#FFFFFE` | content cards (solid) |
| Destructive | `--destructive` | `#A3123A` | errors |
| Confirmed | `--confirmed-fg / -bg` | `#0B6B54 / #DDF4EC` | Confirmed |
| Unclear | `--unclear-fg / -bg` | `#8A4B00 / #FFF0D6` | Unclear |
| Missing | `--missing-fg / -bg` | `#A3123A / #FDE3EA` | Missing |

Fonts: Noto Sans 700 (headings; Droid Sans substitute), Sarala (subheads), Biryani (UI/body), JetBrains Mono (**quotes only**). Touch targets ≥ 44 px. All motion is wrapped in `prefers-reduced-motion`.

Components: liquidcn (shadcn registry, Base UI); liquid glass only on header, dialogs, toasts; content cards use 2px ink stroke.

## 11. Environment variables

Maithili collects these and documents them in `.env.example`; she hands the real values to Arnav **privately** (password manager or direct message, never in Git, chat logs or screenshots). Arnav sets them in Vercel per environment.

| Variable | Scope | Purpose |
|---|---|---|
| `AI_PROVIDER` | server | `mock` or the chosen provider name |
| `AI_API_KEY` | server, secret | provider key |
| `AI_MODEL` | server | model id chosen by benchmark |
| `AI_TIMEOUT_MS` | server | default `30000` |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | server, secret | rate limiting |
| `RATE_LIMIT_PER_MIN` | server | default `20` per IP |
| `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN` | server / client | error monitoring |
| `SENTRY_AUTH_TOKEN` | CI, secret | source-map upload |
| `NEXT_PUBLIC_APP_URL` | client | canonical URL |
| `NEXT_PUBLIC_APP_ENV` | client | `development` / `preview` / `production` |

## 12. Git and PR rules

- `main` is protected and always deployable. No direct pushes. No force-push. No history rewrite.
- Branch names: `<name>/<area>-<short-desc>`, e.g. `rai/review-verbatim-panel`.
- Commits: Conventional Commits (`feat:`, `fix:`, `test:`, `chore:`, `docs:`).
- One PR = one concern, ideally < 400 changed lines. PR template: what, why, screenshots for UI, how it was tested, linked task.
- Required to merge: CI green (typecheck, lint, unit, contract, e2e smoke, build) + 1 approval from the folder owner (Hardhik merges).
- AI-generated code is allowed but must be read, understood and tested by the author. Disclose AI tools used in the PR description.

## 13. Definition of Done (every task)

- [ ] Meets the "Done when" in the owner's plan.
- [ ] Typecheck and lint clean; no `any` without a comment.
- [ ] Unit tests for new logic; e2e updated if a user flow changed.
- [ ] Works with `AI_PROVIDER=mock` and on the preview deployment.
- [ ] Keyboard-usable, labelled, contrast AA, reduced-motion respected.
- [ ] No request text in logs or error reports.
- [ ] Reviewed and merged; preview URL in the PR.

## 14. Production readiness checklist (gate before final submission)

- [ ] Prod deployment on Vercel with custom env; staging mirrors prod.
- [ ] Security headers (CSP, X-Frame-Options, Referrer-Policy, Permissions-Policy) in `middleware.ts` or `next.config`.
- [ ] Rate limiting on all `/api/*`; input length limits enforced server-side.
- [ ] Sentry live with PII scrubbing (request text removed); alert on error spike.
- [ ] `/api/health` monitored.
- [ ] Lighthouse: Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95 on main screens.
- [ ] axe: zero serious/critical issues.
- [ ] Eval: 0 confirmed points without a valid quote across all fixtures; ≥ 80% labelled points recovered.
- [ ] Rollback tested (promote previous deployment).
- [ ] README: setup, env vars, architecture, AI disclosure, known limitations.

## 15. Handoffs (the only cross-person dependencies)

| From → To | What | When |
|---|---|---|
| Divyansh Raj → everyone | `engine/types.ts` + API shapes frozen | Day 1 |
| Maithili → everyone | `fixtures/` (10 requests, labels, 3 mock briefs) | Day 1–2 |
| Arnav → everyone | Repo, CI, mock provider, first preview URL | Day 1–2 |
| Maithili → Arnav | All env-var values (privately) | As soon as accounts exist |
| Arnav → everyone | Real AI on staging | After benchmark |

Everything else is built in parallel against types, fixtures and the mock provider.

## 16. Phases

| Phase | Goal | Exit check |
|---|---|---|
| **P0 Foundation** | Repo, CI, types, fixtures, mock provider, tokens, deploy preview | Empty app deploys; CI green; mock extraction returns fixture points |
| **P1 Core flow** | Paste → extract → labelled review → editable brief, checklist, client questions → copy/download | Problem-statement workflow passes e2e on mock and real AI |
| **P2 Improvements** | Interview + clarity; read-back + Lock/Flex; team split + exports | All three improvements pass e2e; demo in < 10 min |
| **P3 Hardening** | Prod checklist (§14), user tests, fixes | Every box in §14 ticked |
