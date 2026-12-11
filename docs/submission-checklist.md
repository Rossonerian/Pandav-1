# Submission checklist

Final package from Hardhik's plan task 15, plus the production readiness gate in SoT §14. Each line has a "how to verify" step. Items with no confirmed value yet are marked **To be confirmed**.

## A. Final package (plan task 15)

- [ ] **Deployed URL** of production is live. Verify: open the production URL in a private window; the `/intake` page loads with no console errors. Value: To be confirmed.
- [ ] **Repository** is public or shared with the reviewer and `main` is the deployed commit. Verify: `git log -1 --format=%H origin/main` equals the commit shown by the Vercel production deployment. Repo URL: To be confirmed.
- [ ] **README check**: setup, env vars, architecture, AI disclosure, known limitations (SoT §14). Verify: `README.md` has each of the five headings; `.env.example` matches SoT §11 variable names exactly.
- [ ] **Contribution statement** from Arnav (his own contribution, in his words). Verify: statement file or section exists and names the files or PRs he owns. Status: To be confirmed.
- [ ] **AI disclosure** in the README and in each PR description that used AI tools (SoT §12). Verify: `grep -i "ai disclosure" README.md` returns a match; spot-check three merged PRs for the disclosure line.
- [ ] **Screenshots** of intake, review, interview (with "Brief is ready" state), brief editor and hand-off. Verify: each screenshot opens; the interview screenshot shows a status word next to every chip, not colour alone.
- [ ] **Demo recording or screenshots as fallback** for the 3-minute demo (`docs/demo-script.md`). Verify: recording plays on the submission machine. Length: To be confirmed.
- [ ] **Board** is current: every card in `docs/board-cards.md` is either done or has a named owner. Verify: open the GitHub Projects board; no card in P0 or P1 without an owner.

## B. Production readiness gate (SoT §14)

- [ ] **Prod deployment on Vercel** with custom env; staging mirrors prod. Verify: Vercel project shows separate production and staging environments with the same variable names (values not checked here).
- [ ] **Security headers** (CSP, X-Frame-Options, Referrer-Policy, Permissions-Policy) in `src/middleware.ts` or `next.config`. Verify: `curl -sI <prod-url>` shows all four headers (`src/middleware.ts` is present in this repo).
- [ ] **Rate limiting** on all `/api/*` and **input length limits** enforced server-side. Verify: send 21 requests in one minute from one IP; the 21st returns `RATE_LIMITED` (limit from `RATE_LIMIT_PER_MIN`, default 20). Length limit verified by `tests/contract/api.test.ts` (8000 chars question, 2000 chars answer).
- [ ] **Sentry live** with PII scrubbing (request text removed); alert on error spike. Verify: throw a test error in staging; the event arrives with no request text. Alert rule name: To be confirmed.
- [x] **`/api/health` route present** (`src/app/api/health/route.ts`). Live production monitoring: Human-only, open.
- [ ] **Lighthouse**: Performance at least 90, Accessibility at least 95, Best Practices at least 95 on main screens. Verify: run Lighthouse CI on `/intake`, `/review`, `/interview`. Scores: To be confirmed.
- [ ] **axe**: zero serious or critical issues on main screens. Verify: `tests/a11y` run passes. Interview page a11y is covered by the separate interview test, not by this checklist's engine tests. Status: To be confirmed.
- [ ] **Eval**: 0 confirmed points without a valid quote across all fixtures; at least 80% of labelled points recovered. Verify: `tests/eval` reports both numbers. Labels in `fixtures/labels/` are not yet in the repo. Result: To be confirmed.
- [ ] **Engine quote gate** holds: every `confirmed` point in every mock brief has evidence whose quote passes `verifyQuote`. Verify: `pnpm test` (engine unit tests, "returns true for every confirmed quote"). Last run (2026-12-10): 31 passed, 0 failed.
- [ ] **Rollback tested** by promoting the previous deployment. Verify: in Vercel, promote the prior deployment to production, confirm `/intake` loads, then promote the latest again. Date of test: To be confirmed.
- [x] **Typecheck, lint, unit, contract, build** green on branch `hardhik/ui-redesign` (not yet on `main`). Evidence 2026-12-10: `typecheck` exit 0, `lint` exit 0, `test` 8 files / 68 tests passed, `build` exit 0 with 11 routes. Output: `~/.claude/run/council/2026-12-10-briefready-implement/09-test-output.txt`. Contract tests are included in `test`; the separate contract count is not broken out.
- [ ] **No request text in logs or error reports** (SoT §2 rule 6). Verify: `grep -rn "console\." src/app/api` returns no line that logs `request` or `answer`; the contract test "does not log request text" passes. Partial evidence 2026-12-10: `grep -rn "console\." src/app src/components src/lib` returns 0 lines. The contract test is not yet confirmed, so this item stays open.

## C. Bakery run (plan Done-when, to confirm before submission)

- [ ] Bakery fixture: paste, then interview reaches at least 80% clarity in 7 questions or fewer on mock and on real AI. Verify: `pnpm test` interview loop test passes; then run the demo on production with `AI_PROVIDER` set to the real provider. Real-AI result: To be confirmed.
- [ ] Every answer produces a visible change within 400 ms. Verify: manual timing on production with a stopwatch at three answers.
- [ ] "Ask the client" moves the point to on hold and adds it to the ranked, copyable client list. Verify: `tests/unit/engine.test.ts` ASK_CLIENT tests pass; in the UI, copy the list and paste it.
- [ ] All exports download and match the brief; nothing invented. Verify: download all five hand-off files; each bullet in `brief.md` maps to a point in `brief.json`.
- [ ] Interview is fully keyboard-operable. Verify: complete one question using Tab, Enter and Alt+A only.

## Human-only, open

- Deployed URL, public/shared repository URL, and Vercel production/staging environment parity.
- Arnav's contribution statement, screenshots, demo recording, and GitHub Projects board status.
- Live Lighthouse, axe, and real-AI bakery run timings on production, plus Vercel rollback test.

- Engine, AI provider, UI primitives and non-interview screens are stubs (`// STUB(<owner>)`) until their owners land real implementations.
- Items above marked **To be confirmed** are not decided yet and must be filled in before the submission is marked complete.
