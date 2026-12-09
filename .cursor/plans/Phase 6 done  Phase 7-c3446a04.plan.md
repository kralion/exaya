## <!-- c3446a04-41ae-4c3d-a757-dbfd4f24be49 -->

todos:

- id: "doc-phase6"
  content: "Mark Phase 6 complete in tanstack-start-migration.md (heading, status block, footer)"
  status: pending
- id: "vercel-config"
  content: "Keep vercel.json; replace SPA-only rewrites with Nitro/Vercel-compatible config per Start+Nitro docs"
  status: pending
- id: "prod-env-supabase"
  content: "Set production env + Supabase Site URL / redirect URLs for cookie auth"
  status: pending
- id: "prisma-deploy"
  content: "Run prisma migrate deploy against production DATABASE_URL in rollout process"
  status: pending
- id: "artifacts-readme"
  content: "Update README stack line; repo sweep for Next-only files; fix Phase 7 bullet wording"
  status: pending
- id: "manual-smoke"
  content: "Run manual smoke checklist on deployed URL; mark Phase 7 done in doc"
  status: pending
  isProject: false

---

# Phase 6 completion + Phase 7 cutover plan

## A. Mark Phase 6 done (documentation only)

File: [`docs/tanstack-start-migration.md`](docs/tanstack-start-migration.md)

- Add **✅** to the heading: `### Phase 6 — Prisma, lint` (match Phases 0–5).
- Update the **Status** block at the top (~line 5) to include **Phase 6** as done.
- Extend the **Last updated** footer (~line 253) to mention Phase 6 (lint) complete.

No code or dependency changes are required for “Phase 6 done” beyond the doc.

---

## B. Phase 7 — Cutover (implementation)

Phase 7 in the doc today:

```166:169:docs/tanstack-start-migration.md
### Phase 7 — Cutover

- [ ] Single deployment: Start build output; Prisma + Supabase cookies validated on the host.
- [ ] Remove dead Next-only artifacts after parity tests.
```

### B1. Vercel hosting and `vercel.json`

**Locked decision:** Production will run on **Vercel**. The repo **must keep** a [`vercel.json`](vercel.json) and evolve it for this stack—not delete it.

The app builds with **Vite + TanStack Start + Nitro** ([`vite.config.ts`](vite.config.ts)); production entry is **`node .output/server/index.mjs`** ([`package.json`](package.json) `start` script). That is a **Node SSR** style output, not a client-only static export.

**Current gap:** [`vercel.json`](vercel.json) uses a catch-all rewrite to **`/index.html`**, which is a **static SPA** pattern and does not route requests through the Nitro server handler.

**Phase 7 work:** Replace that with a **Vercel + Nitro** configuration aligned with current **TanStack Start** / **Nitro** deployment docs (build command, output directory, serverless/Node runtime as required). Treat this as an implementation task at deploy time: verify the preset or `vercel` build output Nitro generates matches what Vercel expects, and adjust `vercel.json` until SSR and API routes (e.g. `/api/trpc`) work on the preview and production domains.

### B2. Environment and secrets on the host

Align with [`src/env.mjs`](src/env.mjs):

- **Server:** `DATABASE_URL`, `API_RENIEC_*`, `CLOUDINARY_API_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `NODE_ENV`, plus **build-time** `VITE_*` vars embedded in the client bundle.
- **Client:** `VITE_APP_URL`, Cloudinary public keys, Supabase URL/anon key.

**Supabase dashboard:** Set **Site URL** and **Redirect URLs** to the production origin; cookie auth depends on correct domain/scheme. [`src/server/supabase/server-client.ts`](src/server/supabase/server-client.ts) uses cookie parse/serialize on the server—verify login + `auth.session` (tRPC) on the deployed URL.

**Cloudinary:** Preset `ml_default` + folder `exaya` (already documented under Phase 5).

### B3. Prisma on deploy

- Run **`prisma migrate deploy`** (or your approved migration strategy) against production `DATABASE_URL` before or as part of rollout.
- Keep **`prisma generate`** on install ([`package.json`](package.json) `postinstall`) so CI/build produces the client.

### B4. Remove or update stale artifacts

- **[`vercel.json`](vercel.json):** Update per B1 so Vercel serves the Nitro/Start server correctly (keep the file; fix routing/runtime, not remove).
- **[`README.md`](README.md):** Still describes “T3 Stack”; update to **TanStack Start** (and Bun) so newcomers match reality.
- **Repo sweep:** Grep for `next.config`, `src/pages`, `.eslintrc` Next presets—should already be gone; remove any stragglers if found.

### B5. Verification (manual)

Replace “parity tests” with a **manual smoke checklist** (no test runner in repo):

- Build succeeds; server starts and listens.
- Login (`/login`), protected route (`/dashboard` or similar), tRPC calls succeed with cookies.
- One write path (e.g. admin or programación) if applicable.
- Optional: Lighthouse or quick mobile check on critical routes.

Document this checklist briefly under Phase 7 in [`docs/tanstack-start-migration.md`](docs/tanstack-start-migration.md) when closing the phase.

### B6. Close Phase 7 in the doc

- Mark Phase 7 bullets `[x]` once deployment and checks are done.
- Add **✅** to Phase 7 heading and update top **Status** to “migration complete” or equivalent.

---

## Suggested order of work

1. Doc: Phase 6 marked done (section A).
2. Implement Vercel + Nitro–correct `vercel.json` and project settings (section B1); validate on a Vercel preview deploy.
3. Configure prod env + Supabase URLs (Vercel env UI + Supabase dashboard).
4. Run migrations; promote deploy; manual smoke list.
5. README + Phase 7 doc checkboxes + status line.
