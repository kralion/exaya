# After the clone: running this locally

Steps to run Exaya on a fresh machine. The repository no longer uses an ORM: the browser
talks to the Supabase Data API (PostgREST) with the user's JWT and authorization lives in
RLS policies. The only server code that survives is what needs `service_role` (Supabase
Auth admin, the RENIEC token and the anonymous public flows).

Design and rationale: [`docs/data-api-migration.md`](docs/data-api-migration.md).

## 0. Still pending

- **`bun.lock` may be out of date.** `package.json` dropped Prisma and its adapter; if the
  lockfile still lists them, `bun install --frozen-lockfile` (what CI runs) fails. Run
  `bun install` and commit the updated `bun.lock`.
- **The database password was shared in a chat.** Reset it in Supabase
  (Project Settings > Database > Reset database password) before using the
  connection string anywhere.

## 1. Prerequisites

- Bun 1.3.11 (pinned in `package.json` as `packageManager`).
- A Supabase project with the schema applied and the `sql/` scripts run (section 4).

```bash
bun --version        # must be 1.3.11
```

## 2. Install dependencies

```bash
bun install
```

There is no `postinstall` and nothing to generate before the app boots: the Data API types
are committed in `src/types/public.types.ts`.

## 3. Environment variables

```bash
cp .env.example .env
```

Fill in `.env` (it is gitignored):

| Variable                     | Notes                                                                               |
| ---------------------------- | ----------------------------------------------------------------------------------- |
| `VITE_SUPABASE_URL`          | Supabase project URL. Used by the browser client.                                   |
| `VITE_SUPABASE_ANON_KEY`     | Supabase anon key. Sent as the JWT; RLS is the only authorization.                  |
| `SUPABASE_SERVICE_ROLE_KEY`  | Service role key. **Server only** — bypasses RLS. Never `VITE_`-prefixed.           |
| `VITE_APP_URL`               | Base URL of the app (falls back to Netlify's `URL`/`DEPLOY_PRIME_URL`).             |
| `API_RENIEC_URL`             | DNI lookup endpoint (optional: without it, DNI validation is off).                  |
| `API_RENIEC_TOKEN`           | DNI lookup token (optional).                                                        |
| `VITE_CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name (optional: photo upload).                                     |
| `CLOUDINARY_API_SECRET`      | Cloudinary secret, server only (optional).                                          |
| `DATABASE_URL`               | **Optional.** Only to run the `sql/` files with `psql`; the runtime never reads it. |

`src/env.mjs` validates these at boot; only `VITE_SUPABASE_URL`,
`VITE_SUPABASE_ANON_KEY`, `VITE_APP_URL` and `SUPABASE_SERVICE_ROLE_KEY` are required.

## 4. Database

There is no migration tool and no seed script. The SQL is applied **by hand**, in order,
in the Supabase Dashboard SQL Editor (or with `psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f
sql/<file>`). See [`sql/README.md`](sql/README.md) for what each file does and the checks
to run after each step.

The order for a fresh database:

```text
00_preflight_checks.sql   (read-only)
01_link_auth_users.sql
02_add_email.sql
03_drop_legacy_columns.sql   (irreversible)
04_email_required.sql        (optional, once every row is linked)
05_initialize_session.sql
06_rpcs.sql                  (sede_contador_ajustar + unique index on Boleto(viajeId, asiento))
```

After any schema change, **regenerate `src/types/public.types.ts`** with your own script
and commit the result. It is generated code: never edit it by hand (`eslint` and
`.prettierignore` both skip it).

RLS and grants are **not** in `sql/`: the database is expected to arrive already configured
with RLS enabled on all tables, one `access` policy per table, `usage` on `public` for
`authenticated` and `service_role`, and **no** grants for `anon`. The contract those grants
must satisfy is documented in `docs/data-api-migration.md` §5.

## 5. Run the app

```bash
bun run dev        # vite dev
```

Other scripts:

```bash
bun run build      # vite build
bun run start      # serve the build (.output)
```

## 6. Checks before pushing

```bash
bun run format     # prettier --write .
bun run lint       # eslint .
bun run typecheck  # tsc --noEmit
```

CI (`.github/workflows/ci.yml`) runs `format:check`, `lint` and `typecheck` on every push
and pull request to `main`, after `bun install --frozen-lockfile`. A lockfile that
disagrees with `package.json` fails the job before any check runs.

## 7. Deploying

Two targets, one repo:

- **Netlify** builds the SPA (`bun run build` → `dist/`). All routes are client-side; the
  `/*` → `/index.html` rewrite in `netlify.toml` provides the fallback.
- **Netlify Functions** (`netlify/functions/api.ts`) serve `/api/*`. They hold
  `SUPABASE_SERVICE_ROLE_KEY`, `API_RENIEC_*` and answer the unauthenticated public flows.
- **Supabase Edge Functions** (`supabase/functions/admin`) hold the `auth.admin` operations.
  `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are injected by the platform. Deploy with
  `supabase functions deploy admin`. Registration is open: `signup` creates a new tenant,
  its first `Sede` and the `OWNER` user, so there is no invite-code secret anymore.

`vite dev` mounts the Netlify handler as middleware, so `/api/*` works locally without
`netlify dev`.

## 8. How the data layer is organized

```text
src/lib/supabase/     browser client, AppError mapping, query keys, ids, date helpers
src/shared/api/*      one folder per domain: types / db / services / queries
src/shared/api/http.ts  fetch() transport for /api/* and the admin Edge Function
netlify/functions/    public flows without a session (service role, RENIEC proxy)
supabase/functions/   auth.admin operations (create/ban/delete users, sign up)
```

- **`db.ts` is the only file that talks to PostgREST.** `services.ts` shapes rows for the
  UI and never imports `queries.ts`.
- **Ids are generated client-side** (`newId()`, nanoid): no table has a `DEFAULT` on `id`.
- **Timestamps are `TIMESTAMP(3)` without time zone.** PostgREST returns
  `"2025-02-14T13:14:01.611"` (no `Z`). Write with `toWallClock()`, never with
  `toISOString()` — that would shift the value 5 hours.
- **Relations that are `NOT NULL` in the database are typed as non-nullable.** PostgREST
  infers embedded to-one relations as `| null` (it is a left join), so each `db.ts` query
  narrows once with `as unknown as <Type>` at its single return point. Everything
  downstream gets clean types.

## 9. What changed recently

- **TanStack Start and tRPC removed.** The app is a Vite SPA (`index.html` + `src/main.tsx`,
  `@tanstack/router-plugin` generates `routeTree.gen.ts`). Data goes straight to PostgREST
  from `src/shared/api/*`; the few operations that need the service role live in the two
  function folders above and are called with `fetch`.
- **Prisma removed.** No `prisma/`, no generated client, no `DATABASE_URL` at runtime. The
  Data API (PostgREST) is the only way to read and write.
- **Authorization moved to RLS.** `anon` has no grants at all: every public screen
  (`/registro`, seat map, anonymous purchase, parcel tracking) goes through the Netlify
  Function using the service role with reduced projections.
- **Feature isolation:** `eslint.config.js` blocks a feature importing another feature and
  blocks deep imports into a feature's `components/` or `api/`. Import a feature through
  its `index.tsx` only. Cross-feature catalogs (routes, buses, drivers) live in
  `src/shared/api/`.
- **Zustand:** global UI state lives in `src/stores/` (`menu`, `theme`, `message`,
  `notification`, `supabase`). `src/contexts/` and `src/context/` are gone;
  `theme-store` owns `localStorage` and the `dark` class.
- **Shared table:** every feature table uses `src/components/common/data-table.tsx` for
  loading and empty states.
- **Assistant:** the voice input lives in `src/features/asistente`, opened by a floating
  button, not in the header.
- **Landing and login:** both use photos from `src/assets/images` (Pexels License).
