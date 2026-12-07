# After the clone: running this locally

Steps to run Exaya on a fresh machine. The repository is on Prisma 7 with a driver
adapter, so the generated client is not committed and must be built before the app,
the typecheck or the seed will work.

## 0. Still pending

- **`bun.lock` is out of date.** `package.json` asks for Prisma 7, but the lockfile
  still pins Prisma 6, so `bun install --frozen-lockfile` (what CI runs) fails.
  Run `bun install` and commit the updated `bun.lock`.
- **The database password was shared in a chat.** Reset it in Supabase
  (Project Settings > Database > Reset database password) before using the
  connection strings anywhere.

## 1. Prerequisites

- Bun 1.3.11 (pinned in `package.json` as `packageManager`).
- A Supabase project with the schema applied, or any Postgres reachable by URL.

```bash
bun --version        # must be 1.3.11
```

## 2. Install dependencies

```bash
bun install
```

`bun install` triggers `postinstall`, which runs `prisma generate`. If you skipped
scripts, or you changed `prisma/schema.prisma`, run it yourself:

```bash
bunx prisma generate
```

The client is written to `src/server/generated/prisma/`. That folder is gitignored
(`.gitignore`, `.prettierignore`, `eslint.config.js` all skip it), so it never
exists after a fresh clone until this step runs. Typecheck and lint fail without it.

## 3. Environment variables

```bash
cp .env.example .env
```

Fill in `.env` (it is gitignored):

| Variable                     | Notes                                                               |
| ---------------------------- | ------------------------------------------------------------------- |
| `DATABASE_URL`               | Postgres URL. Used by the runtime client **and** by migrations.     |
| `DIRECT_URL`                 | Session pooler (port 5432). Needed for migrations through a pooler. |
| `VITE_SUPABASE_URL`          | Supabase project URL.                                               |
| `VITE_SUPABASE_ANON_KEY`     | Supabase anon key.                                                  |
| `SUPABASE_SERVICE_ROLE_KEY`  | Supabase service role key. Server only.                             |
| `API_RENIEC_URL`             | DNI lookup endpoint.                                                |
| `API_RENIEC_TOKEN`           | DNI lookup token.                                                   |
| `VITE_CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name.                                              |
| `SIGNUP_INVITE_CODE`         | Code required by the registration form.                             |

Both connection strings come from Supabase > Project Settings > Database:

```bash
# Transaction mode pooler (IPv4).
DATABASE_URL="postgresql://postgres.<project-ref>:<password>@aws-0-sa-east-1.pooler.supabase.com:6543/postgres?pgbouncer=true"

# Session mode pooler, used for migrations.
DIRECT_URL="postgresql://postgres.<project-ref>:<password>@aws-0-sa-east-1.pooler.supabase.com:5432/postgres"
```

Prisma 7 changed how SSL certificates are verified. If the connection is refused
against a Supabase pooler, that check is the first thing to look at.

## 4. Database

Migrations and the client both need `prisma generate` to have run first.

```bash
# Apply the existing migrations (non-destructive).
bunx prisma migrate deploy

# Or, during development, create and apply a new migration.
bunx prisma migrate dev
```

`prisma.config.ts` reads the datasource URL from `DIRECT_URL` (session pooler,
port 5432), falling back to `DATABASE_URL` when only one URL is set. Migrations
behind PgBouncer in transaction mode can fail on DDL, so keep both URLs in `.env`.

Optional seed (reads user `id = 1`, run with Bun so it needs no extra runner):

```bash
bun run db-seed
```

## 5. Run the app

```bash
bun run dev        # vite dev
```

Other scripts:

```bash
bun run build      # vite build
bun run start      # serve the build (Netlify output)
```

## 6. Checks before pushing

```bash
bun run format     # prettier --write .
bun run lint       # eslint .
bun run typecheck  # tsc --noEmit
```

CI (`.github/workflows/ci.yml`) runs `format:check`, `lint` and `typecheck` on
every push and pull request to `main`, after `bun install --frozen-lockfile`. A
lockfile that disagrees with `package.json` fails the job before any check runs.
Do not `git add` `src/server/generated/`: it is generated, and CI regenerates it.

## 7. Deploying to Netlify

Set the same variables as `.env` in the site's environment variables, then run
`prisma generate` in the build (it already runs on install through
`postinstall`). `DATABASE_URL` must be the pooler URL there, not the direct one.

## 8. What changed recently

- **Prisma 7:** `prisma-client` generator with output in `src/server/generated/prisma`,
  no `url` in the `datasource` block, connection through `@prisma/adapter-pg`
  (`src/server/db.ts`), `tsconfig.json` target `ES2023`, migrations reading
  `DIRECT_URL`, and the seed run with `bun prisma/seed.ts`.
- **Feature isolation:** `eslint.config.js` blocks a feature importing another
  feature and blocks deep imports into a feature's `components/` or `api/`. Import
  a feature through its `index.tsx` only. See `src/features/README.md`.
- **Zustand:** global UI state lives in `src/stores/` (`menu`, `theme`, `message`,
  `notification`, `supabase`), so no React Context remains in app code.
  `src/contexts/` and `src/context/` are gone; `theme-store` owns `localStorage`
  and the `dark` class.
- **Shared table:** every feature table uses `src/components/common/data-table.tsx`
  for loading and empty states.
- **Assistant:** the voice input lives in `src/features/asistente`, opened by a
  floating button, not in the header.
- **Landing and login:** both use photos from `src/assets/images` (Pexels License).
