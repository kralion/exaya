## <!-- 8d0e2f61-47c7-4d03-8793-1872c991c1e4 -->

todos:

- id: "delete-marketing-routes"
  content: "Delete features, contacto, planes, \_trpc/\* public routes; restore login.tsx at root; remove \_trpc.tsx"
  status: pending
- id: "root-trpc-index"
  content: "\_\_root: restore TrpcProvider; \_app: remove TrpcProvider; add index redirect to /dashboard or /login"
  status: pending
- id: "purge-landing-assets"
  content: "Remove use-marketing-auth, landing/AOS/nav components as orphaned; fix app links"
  status: pending
- id: "verify-routes-tsc"
  content: "Regenerate route tree via dev; tsc + eslint"
  status: pending
  isProject: false

---

# Authenticated-only app (no marketing)

## Goal

- **No marketing pages** (landing, features, contacto, planes, etc.).
- **Only one public route:** `/login`.
- **Everything else** requires authentication (existing [`RequireAuth`](src/shared/auth/require-auth.tsx) + [`/_app`](src/routes/_app.tsx) pattern).
- **Simpler provider tree:** one [`TrpcProvider`](src/utils/trpc-provider.tsx) at [`__root.tsx`](src/routes/__root.tsx); remove the [`/_trpc`](src/routes/_trpc.tsx) shell and duplicate React Query trees.

## Routes to remove (delete route files)

| File                                                                                   | Notes                                                                                    |
| -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| [`src/routes/index.tsx`](src/routes/index.tsx)                                         | Replaced by a tiny redirect route (see below).                                           |
| [`src/routes/features.tsx`](src/routes/features.tsx)                                   | Delete.                                                                                  |
| [`src/routes/contacto.tsx`](src/routes/contacto.tsx)                                   | Delete.                                                                                  |
| [`src/routes/planes.tsx`](src/routes/planes.tsx)                                       | Delete.                                                                                  |
| [`src/routes/_trpc.tsx`](src/routes/_trpc.tsx)                                         | Delete after relocating login.                                                           |
| [`src/routes/_trpc/login.tsx`](src/routes/_trpc/login.tsx)                             | Move to [`src/routes/login.tsx`](src/routes/login.tsx) with `createFileRoute("/login")`. |
| [`src/routes/_trpc/boletos/...`](src/routes/_trpc/boletos/)                            | Delete public boletos flows (aligned with “auth only”).                                  |
| [`src/routes/_trpc/encomiendas/rastreo.tsx`](src/routes/_trpc/encomiendas/rastreo.tsx) | Delete public rastreo (or reintroduce later under `/_app` if product requires it).       |

## Routes to add / adjust

1. **Root `/`** — new [`src/routes/index.tsx`](src/routes/index.tsx): component that **redirects** — if session authenticated (via existing [`useSession`](src/hooks/use-session.ts) **after** restoring root `TrpcProvider`) navigate to `/dashboard`, else `/login`. Alternatively use `beforeLoad` + server-friendly redirect; keep implementation minimal.

2. **`/login`** — single file at root; must sit **outside** `/_app` but **inside** root layout. Wrap with **`TrpcProvider` at root** so `useSession` + `api.useUtils()` keep working (same as pre–split architecture).

## Provider / layout changes

- [`src/routes/__root.tsx`](src/routes/__root.tsx): restore **`<TrpcProvider>`** wrapping the same subtree as today (around `MenuProvider`, etc.), matching previous behavior.
- [`src/routes/_app.tsx`](src/routes/_app.tsx): **remove** the inner `TrpcProvider` wrapper (avoid double providers).
- Login page no longer needs a separate `_trpc` parent once root provides tRPC.

## Code and assets to delete or stop using

- [`src/hooks/use-marketing-auth.ts`](src/hooks/use-marketing-auth.ts) — delete if unused.
- Landing-only UI: [`src/components/landing/`](src/components/landing/), [`src/components/ui/landingpage/`](src/components/ui/landingpage/) — remove files that are only referenced by deleted routes; fix any stray imports (e.g. layout, footer) or delete those wrappers if nothing left references them.
- [`src/utils/AOS.tsx`](src/utils/AOS.tsx) — remove if only landing used it; otherwise delete import sites first then file.

## App navigation / links

- Search for links to `/features`, `/contacto`, `/planes`, `/boletos`, `/encomiendas/rastreo` in [`src/components/common/`](src/components/common/) (header, footer, sidebar) and **remove or point** to in-app routes (e.g. `/pasajes`, `/dashboard`) as appropriate.

## Regeneration

- After file moves/deletes, run dev once so [`src/routeTree.gen.ts`](src/routeTree.gen.ts) regenerates (TanStack Router).

## Verification

- `bun run tsc -b`, eslint on touched files.
- Manual: unauthenticated → `/` and `/dashboard` funnel to login; after login → `/` and app routes work; **no** marketing URLs.

```mermaid
flowchart TD
  root["/__root: ConfigProvider + TrpcProvider"]
  login["/login public"]
  idx["/ redirect"]
  app["/_app/* authenticated"]
  root --> login
  root --> idx
  root --> app
  idx -->|"session"| dash["/dashboard"]
  idx -->|"no session"| login
```
