# BriefReady engine integration

The v1 wire types stay in `src/engine/types.ts`. Import pure operations from `@/engine`, validation from `@/engine/schemas` and `@/engine/api`, and React bindings from `@/engine/store/BriefProvider`.

## Read and update a brief

- Create with `createEmptyBrief(request, intake, now)`. Pass the original request and an explicit ISO timestamp. Validate unknown saved input with `validateBrief(value)`. A null result means the data cannot be used. Keep the original available for recovery.
- Use `tryApplyAction(current, action, now)` for a local error code or `reducer(current, action, now)` for the existing dispatch flow. Pass `base: current` on asynchronous results and approvals. A changed snapshot rejects a stale result. IDs, the stop flag and pending calls belong to the session.
- The extraction route calls `verifyPoints` before responding. In the editor, a reviewer checks the interpretation against its receipt before confirming. A numeric fragment, vague wording or negation can require clarification even with a matching substring. The checks are heuristic. A recorded client reply proves what was entered, not who typed it.
- `inspect(brief, { stopped, skippedIds, estimates })` reports the interview outcome, eligible point IDs, task holds, unassigned work, loads and prompt permission. Check `ok` before using the results. The interview may stop with a missing must at 80% clarity. Its dependent tasks remain held.

## Planning and downloads

`planningPoints` selects confirmed goals, scope and features for a proposed split. A proposal with an unset commitment remains held until review. The team route accepts legacy mixed-status inputs for compatibility. New callers send confirmed points only. `validateTasks` checks returned proposals against the full graph and exposes rejected records separately.

Pass a local `ReadonlyMap<string, number>` of reviewed one-week estimates keyed by task ID. Discard estimates when proposals change. Missing estimates leave capacity unverified. Known overflow remains visible. Estimates do not enter v1. The UI cannot certify capacity from task titles.

`preparePlanPrompt` checks the current approval, receipts, corrections and dependencies. Only eligible work may become instructions. Review generated files manually before sharing. The JSON recovery download contains private answers and stays separate. The existing browser collection format and legacy migration are preserved. Conflicts pause autosave. Browser storage has no atomic cross-tab writes.

## Local checks

Use the pinned pnpm version, `pnpm install --frozen-lockfile` and `AI_PROVIDER=mock`. Run `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm build`. The mock demonstrates local behavior. Real-provider staging, deployment and team review remain separate checks.

AI assistance disclosure — OpenAI Codex assisted with implementation and tests. No new runtime dependencies were added.
