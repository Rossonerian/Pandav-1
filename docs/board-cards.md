# GitHub Projects board seed (BriefReady)

Import these cards into a GitHub Projects board. Columns map to SoT §16 phases.

- Card IDs: `H` = Hardhik (plan tasks 1-15), `R` = Divyansh Rai, `J` = Divyansh Raj, `A` = Arnav, `M` = Maithili.
- Owners for `R`, `J`, `A`, `M` come only from SoT §5 (folder ownership) and §15-16 (handoffs and phases).
- Status key: **stub landed — owner replaces: `<path>`** means a `// STUB(<owner>)` placeholder already exists in this repo at that path. The owner replaces it with the real implementation. "Present" means the file exists but its stub header was not checked. "Missing" means no file yet.

## P0 Foundation

| ID | Card | Owner | Status |
|---|---|---|---|
| H1 | App shell: header, stepper Intake → Review → Interview → Read-back → Team → Hand-off, persistent "Clear everything" | Hardhik | stub landed — owner replaces: `src/components/AppShell.tsx`, `src/app/page.tsx` |
| H2 | Set up the team board (GitHub Projects): one card per task from all five plans, owners, phases as columns | Hardhik | this file is the seed |
| H3 | Agree the day-1 contract with Raj; confirm repo and CI live with Arnav | Hardhik | contract stub landed — `src/engine/types.ts`; CI missing (`.github/workflows/`) |
| J1 | Freeze `engine/types.ts` (SoT §6) and API shapes (SoT §7) | Divyansh Raj | stub landed — owner replaces: `src/engine/types.ts` |
| J2 | `lexicon.ts`: vague-word list used by `verify` and `rank` | Divyansh Raj | missing |
| J3 | `verify.ts`: normalise + `verifyQuote` against request and answers (SoT §8) | Divyansh Raj | stub landed — owner replaces: `src/engine/verify.ts` |
| R1 | `components/ui` primitives: Button, Card, Tabs, Toast (tokens only, 44 px targets) | Divyansh Rai | stub landed — owner replaces: `src/components/ui/{Button,Card,Tabs,Toast}.tsx` |
| R2 | `components/feedback`: StatusChip (word plus colour), ClarityBar, RequestHighlights | Divyansh Rai | stub landed — owner replaces: `src/components/feedback/{StatusChip,ClarityBar,RequestHighlights}.tsx` |
| R3 | Design tokens: 12 tokens in `styles/tokens.css` (SoT §10) | Divyansh Rai | present — owner replaces: `src/styles/tokens.css` |
| A1 | Repo, CI (typecheck, lint, unit, contract, e2e smoke, build) and first preview URL | Arnav | repo present; CI missing (`.github/workflows/`) |
| A2 | `ai/provider.ts` and `ai/mockProvider.ts` behind `AI_PROVIDER` (default `mock`) | Arnav | stub landed — owner replaces: `src/ai/provider.ts`, `src/ai/mockProvider.ts` |
| A3 | `ai/schemas.ts`: Zod for all API input and AI output, `ApiError` | Arnav | stub landed — owner replaces: `src/ai/schemas.ts` |
| M1 | `fixtures/requests/*.txt`: 10 sample requests | Maithili | partial: `fixtures/requests/bakery.txt` present, 9 missing |
| M2 | `fixtures/labels/*.json`: labelled answers for each request | Maithili | missing |
| M3 | `fixtures/mockBriefs/*.json`: 3 mock briefs | Maithili | partial: `fixtures/mockBriefs/bakery.json` present, 2 missing |
| M4 | `.env.example` with documented env vars (SoT §11) | Maithili | missing |
| M5 | Receive all env-var values privately from Maithili (never in Git or chat) | Arnav | process card |

## P1 Core flow

| ID | Card | Owner | Status |
|---|---|---|---|
| H4 | Interview screen: three panes on desktop, stacked on mobile (request highlights, thread, live brief) | Hardhik | built — `src/app/(workspace)/interview/page.tsx` |
| H5 | Brief editor: inline edit of every point, "To be confirmed", checklist toggle, copy buttons with toasts | Hardhik | built — `src/app/(workspace)/interview/BriefEditor.tsx` |
| H6 | Hand-off panel: tabs for brief.md, context.md, plan-prompt.md, client-questions.txt, brief.json; copy, download, Download all | Hardhik | built — `src/app/(workspace)/interview/HandoffPanel.tsx` |
| J4 | `clarity.ts`: `computeClarity` with zero-weight guard, `shouldStopInterview` (SoT §8) | Divyansh Raj | stub landed — owner replaces: `src/engine/clarity.ts` |
| J5 | `rank.ts`: `nextPoint(brief, skippedIds)` with section 8 score and tie-breaks | Divyansh Raj | stub landed — owner replaces: `src/engine/rank.ts` |
| J6 | `reducer.ts`: ANSWER_QUESTION, ASK_CLIENT, EDIT_POINT, SET_STATUS gate, follow-up depth cap | Divyansh Raj | stub landed — owner replaces: `src/engine/reducer.ts` |
| J7 | `checklist.ts` and `exports/{brief,context,planPrompt}.ts` | Divyansh Raj | stub landed — owner replaces: `src/engine/checklist.ts`, `src/engine/exports/*.ts` |
| J8 | `store/BriefProvider.tsx`: state, skippedIds, localStorage with SSR guard | Divyansh Raj | present — owner replaces: `src/engine/store/BriefProvider.tsx` |
| R4 | `(workspace)/intake`: paste box and intake line | Divyansh Rai | stub landed — owner replaces: `src/app/(workspace)/intake/page.tsx` |
| R5 | `(workspace)/review`: verbatim panel and labelled points | Divyansh Rai | stub landed — owner replaces: `src/app/(workspace)/review/page.tsx` |
| R6 | `dev/gallery`: component gallery, dev only | Divyansh Rai | missing |
| A4 | `/api/question` and `/api/followup`: Zod in and out, `AI_TIMEOUT_MS`, `ApiError`, no request text in logs | Arnav | stub landed — owner replaces: `src/app/api/question/route.ts`, `src/app/api/followup/route.ts` |
| A5 | `ai/prompts/` with `PROMPT_VERSION`; request wrapped as data; low temperature (SoT §9) | Arnav | missing |
| A6 | `/api/extract`: verify every quote server-side before responding | Arnav | missing |
| M6 | `tests/unit/engine.test.ts` and `tests/unit/interviewLoop.test.ts` | Maithili | drafted in PR 5 (`tests/unit/`); one assertion fails on the follow-up cap bug (J6) |

## P2 Improvements

| ID | Card | Owner | Status |
|---|---|---|---|
| H7 | One-on-one loop: `nextPoint` → `/api/question` → answer or Ask the client → `/api/followup` → next | Hardhik | `src/app/(workspace)/interview/InterviewThread.tsx` present, in progress |
| H8 | Live feedback: chip flip, highlight recolour, clarity bar move, focus ring, within 400 ms | Hardhik | built — `src/app/(workspace)/interview/InterviewThread.tsx` (change line, chip pulse, highlight recolour, focus ring); 400 ms timing not measured yet |
| H9 | Stop conditions: "Brief is ready" state with counts, client questions, continue or keep refining; skip and stop at any time | Hardhik | uses `shouldStopInterview` (`src/engine/clarity.ts`, stub landed) |
| H10 | Error handling: retry plus skip on AI timeout or invalid output; never lose answers | Hardhik | in `InterviewThread.tsx` |
| J9 | `clientQuestions.ts`: ranked, de-duplicated, plain language, cap 7 | Divyansh Raj | stub landed — owner replaces: `src/engine/clientQuestions.ts` |
| J10 | `lib/`: small shared helpers | Divyansh Raj | missing |
| R7 | `readback/`: client read-back page with Lock and Flex per point | Divyansh Rai | stub landed — owner replaces: `src/app/readback/page.tsx` |
| R8 | `team/`: team input and lanes UI | Divyansh Rai | stub landed — owner replaces: `src/app/team/page.tsx` |
| A7 | `/api/team-split`: engine re-checks every task; tasks on unclear points set `onHold` | Arnav | missing |
| A8 | Real AI provider chosen by benchmark behind `provider.ts`; `AI_MODEL`, `AI_API_KEY` | Arnav | missing |
| M7 | `tests/contract/api.test.ts` for `BAD_INPUT`, `ApiError` and no request-text logging | Maithili | drafted in PR 5 (`tests/contract/`) |
| M8 | `tests/e2e`: problem-statement workflow passes on mock and real AI | Maithili | missing |

## P3 Hardening

| ID | Card | Owner | Status |
|---|---|---|---|
| H11 | Review every PR within 24 hours; merge only on green CI and owner approval | Hardhik | process |
| H12 | Weekly 15-minute sync: done, next, blocked | Hardhik | process |
| H13 | Run 5 user tests with Maithili; triage findings into cards | Hardhik | process |
| H14 | `docs/demo-script.md`: 3-minute and 10-minute bakery demo, rehearsed on production | Hardhik | drafted in PR 5 (`docs/demo-script.md`) |
| H15 | Final submission package: deployed URL, repo, README check, contribution statement, disclosure, screenshots | Hardhik | drafted in PR 5 (`docs/submission-checklist.md`) |
| A9 | `middleware.ts`: rate limit (`RATE_LIMIT_PER_MIN`) and security headers (CSP, X-Frame-Options, Referrer-Policy, Permissions-Policy) | Arnav | missing |
| A10 | `/api/health` (GET) for monitoring | Arnav | missing |
| A11 | Sentry with request text scrubbed; Vercel Analytics without request content | Arnav | missing |
| J11 | Engine test suite: quote gate, clarity, ranking, client questions, exports | Divyansh Raj | `tests/unit/engine.test.ts` drafted; follow-up cap assertion fails (BUG) |
| M9 | `tests/a11y`: axe-core clean on main screens (zero serious or critical) | Maithili | missing |
| M10 | `tests/eval`: 0 confirmed points without a valid quote; at least 80% of labelled points recovered | Maithili | missing |
| A12 | Security audit handoff: move Gemini `?key=` (`src/ai/provider.ts:136`) to `x-goog-api-key` header, tighten `unsafe-inline`/`unsafe-eval` CSP (`src/middleware.ts:12`), harden `x-forwarded-for` (`src/middleware.ts:34-41`), add fail-closed RL option (`src/middleware.ts:84-86`), and enforce streaming 64KB byte limit for chunked `/api/*` payloads (`src/middleware.ts:113-126`, `src/ai/routeHelper.ts:27`) | Arnav | tracked (`@arnav-kashyap`) |
