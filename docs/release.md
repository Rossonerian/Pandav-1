# Release & Rollback Process

## Environments
- **Preview:** Every pull request gets an automatic Vercel preview deployment (`AI_PROVIDER=mock` unless staging keys are configured).
- **Staging:** `staging` branch deploys to the Vercel staging environment (mirrors production env vars).
- **Production:** `main` branch deploys to production. Protected by CI checks + 1 owner approval.

## Release Checklist
1. **Merge to `staging`:** Verify CI (`typecheck`, `lint`, `unit`, `contract`, `build`, `secret-scan`) is green.
2. **Staging sign-off:**
   - Check `/api/health` returns `200 { "ok": true, "version": "..." }`.
   - Verify security headers (`CSP`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`).
   - Run the Bakery flow end-to-end on staging.
   - Confirm Sentry receives a test error with **zero request text** (scrubbed by `scrubSentryEvent`).
3. **Promote to production:** Open PR from `staging` -> `main`, get 1 review approval, merge.
4. **Smoke test production:**
   - `curl -sI https://<prod-url>/api/health`
   - Open `/intake` in a private window and verify no console errors.
5. **Tag release:**
   ```bash
   git tag -a v0.1.0 -m "Release v0.1.0"
   git push origin v0.1.0
   ```

## Rollback Procedure
1. In the Vercel dashboard, open **Deployments** for the production project.
2. Locate the previous known-good production deployment.
3. Click **... -> Promote to Production**.
4. Verify `curl -s https://<prod-url>/api/health` returns `200 OK` and `/intake` loads cleanly.
5. Record the rollback in the incident log below.

## Rollback Rehearsal Log
- **Date:** To be confirmed (rehearse once Vercel project is connected)
- **Previous Deployment ID:** To be confirmed
- **Verification:** To be confirmed
