## <!-- ce679167-c42d-4738-85f7-d3e0c7c518ad -->

todos:

- id: "env-mjs"
  content: "Update src/env.mjs: VITE*\* schema keys, processEnv (import.meta.env for VITE*\*), Proxy prefix VITE\_"
  status: pending
- id: "api-ts"
  content: "Update src/utils/api.ts: import.meta.env.VITE_APP_URL + dev check via import.meta.env"
  status: pending
- id: "vite-env-dts"
  content: "Extend src/vite-env.d.ts ImportMetaEnv for VITE\_\* keys"
  status: pending
- id: "env-ts-docs"
  content: "Resolve duplicate src/env.ts (delete or sync) + update docs/tanstack-start-migration.md"
  status: pending
- id: "cloudinary-ui"
  content: "If next-cloudinary is restored: wire cloudName/apiKey from VITE\_\* or env module"
  status: pending
  isProject: false

---

# Migrate `NEXT_PUBLIC_*` to `VITE_*` and `import.meta.env`

## Scope (from repo search)

| Location                                                               | What changes                                                                                                                                                                             |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`src/env.mjs`](src/env.mjs)                                           | Schema keys, `processEnv` mapping, comment + **Proxy** guard (`NEXT_PUBLIC_` → `VITE_`)                                                                                                  |
| [`src/env.ts`](src/env.ts)                                             | Same renames in schema + `import.meta.env` reads (kept in sync with `env.mjs` or removed—see below)                                                                                      |
| [`src/utils/api.ts`](src/utils/api.ts)                                 | `getBaseUrl()`: `process.env.NEXT_PUBLIC_APP_URL` → `import.meta.env.VITE_APP_URL`; logger: `process.env.NODE_ENV` → `import.meta.env.MODE === "development"` (or `import.meta.env.DEV`) |
| [`src/vite-env.d.ts`](src/vite-env.d.ts)                               | Extend Vite’s `ImportMetaEnv` with `VITE_APP_URL`, `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_API_KEY` (and any other `VITE_*` you add)                                              |
| [`docs/tanstack-start-migration.md`](docs/tanstack-start-migration.md) | Replace `NEXT_PUBLIC_*` mentions with `VITE_*`                                                                                                                                           |

**No other TS/TSX files** reference `NEXT_PUBLIC_*` or `env.NEXT_PUBLIC_*` today.

## Variable mapping

- `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` → `VITE_CLOUDINARY_CLOUD_NAME`
- `NEXT_PUBLIC_CLOUDINARY_API_KEY` → `VITE_CLOUDINARY_API_KEY`
- `NEXT_PUBLIC_APP_URL` → `VITE_APP_URL`

In [`src/env.mjs`](src/env.mjs), rename the **Zod keys and merged object properties** to match (e.g. `VITE_CLOUDINARY_CLOUD_NAME`), so `env.VITE_*` is consistent everywhere. Update the client Proxy so only names starting with `VITE_` are allowed on the client (same role as today’s `NEXT_PUBLIC_` check).

For `processEnv` in `env.mjs`:

- **Public (Vite client) vars**: read from `import.meta.env.VITE_*` (Vite only exposes `VITE_`-prefixed vars to the client bundle; this matches your goal).
- **Server-only vars** (`DATABASE_URL`, `NEXTAUTH_SECRET`, etc.): keep using `process.env.*` unless you have already standardized on `import.meta.env` for the server in this stack—[`src/env.ts`](src/env.ts) currently uses `import.meta.env` for everything, but **`env.ts` is unused** and does not implement the client/server split Proxy. **Recommendation:** keep server secrets on `process.env` inside `env.mjs` to avoid accidentally relying on Vite’s client exposure rules for non-`VITE_` keys, unless you verify Nitro/TanStack Start injects them on `import.meta.env` for SSR.

## `src/env.ts` vs `src/env.mjs`

- Today only [`@/env.mjs`](src/env.mjs) is imported (server files).
- [`src/env.ts`](src/env.ts) is a duplicate without the Proxy and would be **unsafe** as a single client+server import if it validated all secrets at once.

**Recommendation:** After updating `env.mjs`, either **delete `env.ts`** and fix [`docs/tanstack-start-migration.md`](docs/tanstack-start-migration.md) (line ~248 references `env.ts`) or **replace `env.ts` with a thin re-export** from `env.mjs` to avoid two sources of truth. Pick one module as canonical.

## `next-cloudinary` / Cloudinary UI

Components import `next-cloudinary` but **`package.json` does not list it**—worth fixing separately. When that dependency exists, confirm whether it reads `NEXT_PUBLIC_CLOUDINARY_*` from `process.env` at runtime. If it does, pass explicit props (e.g. `cloudName={import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}`) or use a small wrapper that reads from your validated `env` module so behavior does not depend on Next-specific env names.

## Operational / local steps (you)

- Rename keys in `.env` (and any hosting dashboard: Vercel, etc.) from `NEXT_PUBLIC_*` to `VITE_*` as above.
- No code search hit CI/Docker for `NEXT_PUBLIC_`; grep again after edits if you add deployment files later.

## Verification (when you run commands)

- `bun run tsc -b` and `bun run lint` (per your rules; no `build`/`dev` unless you ask).
