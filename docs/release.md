# Release & Rollback Runbook

## Environments
| Environment | Branch | `NEXT_PUBLIC_APP_ENV` | `AI_PROVIDER` |
|---|---|---|---|
| Preview | PR branches | `preview` | `mock` (or staging test key) |
| Staging | `staging` | `preview` | Real provider (after benchmark) |
| Production | `main` | `production` | Real provider |

## Standard Release Process
1. **CI Gate:** Ensure GitHub Actions (`checks` and `secret-scan`) are green on the PR targeting `staging` or `main`.
2. **Staging Sign-off:**
   - Merge to `staging` and wait for Vercel staging deployment.
   - Verify `GET /api/health` returns `{"ok":true,"version":"..."}`.
   - Run the bakery flow (`/intake` → `/review` → `/interview` → `/readback` → `/team`).
   - Confirm Sentry receives zero scrubbed-PII leaks and zero unexpected errors.
3. **Promote to Production:**
   - Open PR from `staging` → `main`, get 1 owner approval, and merge (no force-push).
4. **Production Smoke Test:**
   - `curl -sI https://<prod-domain>/intake` → verify `Content-Security-Policy`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`.
   - `curl -sf https://<prod-domain>/api/health` → `{"ok":true,"version":"..."}`.
5. **Tag Release:**
   - `git tag -a v0.x.y -m "Release v0.x.y" && git push origin v0.x.y`.

## Rollback Procedure
If production exhibits elevated 5xx errors in Sentry, a failed `/api/health` check, or a broken user flow:
1. **Immediate Rollback (Vercel):**
   - Open Vercel Dashboard → Project → **Deployments** → locate the last known-good Production deployment → **⋯ → Promote to Production** (or via CLI: `vercel promote <previous-deployment-url>`).
2. **Verify Rollback:**
   - Confirm `GET /api/health` returns `200 OK` and `/intake` loads cleanly in a private browser window.
3. **Post-Incident:**
   - Open a `fix:` PR against `main` with a regression test before re-deploying.

## Rollback Rehearsal Log
- **Status:** Procedure documented; live Vercel dashboard rehearsal to be recorded once production Vercel project & team env vars are finalized.
