## <!-- 8d0e2f61-47c7-4d03-8793-1872c991c1e4 -->

todos:

- id: "move-theme-app-layout"
  content: "Remove ThemeToggle from \_\_root; implement theme + ThemeToggle in AppLayout or ThemeContext; avoid FloatButton on document edge"
  status: pending
- id: "antd-app-strict"
  content: "Add antd App wrapper and/or vite reactStrictMode false"
  status: pending
- id: "trpc-origin-url"
  content: "Explicit /api/trpc URL on client with window.location.origin"
  status: pending
- id: "verify"
  content: "tsc + manual /login and /dashboard; confirm no validateDOMNesting and tRPC parses JSON"
  status: pending
  isProject: false

---

# Fix `<div>` under `#document`, Ant Design `findStyles`, and tRPC JSON errors

## Root cause A: `ThemeToggle` + `FloatButton` on the root layout

The stack trace points to [`src/components/common/theme-toggle.tsx`](src/components/common/theme-toggle.tsx) (`FloatButton.Group` → `div`) inside [`RootLayout`](src/routes/__root.tsx). **`validateDOMNesting: <div> cannot appear as a child of <#document>`** means that subtree is being attached where the DOM only allows `html` (i.e. invalid top-level structure during SSR/hydration with TanStack Start + Fragment + `HeadContent`/`Scripts`).

**Fix (structural, minimal):** Remove **`ThemeToggle`** (and, if you want the same reasoning for static APIs, **`Notification`**) from **`__root.tsx`**. Render them only inside the authenticated shell — [`src/components/common/layout.tsx`](src/components/common/layout.tsx) (`AppLayout`), which is already under `/_app` and a normal `div`/`Layout` tree.

- Login and `/` redirect stay visually simple (no floating chrome).
- Dark mode: keep `setTheme` state in `__root` **only if** you still drive `ConfigProvider` `algorithm` from it; otherwise move theme state next to `ThemeToggle` inside `AppLayout` and pass `ConfigProvider` `algorithm` from there, **or** keep reading `document.documentElement` / `localStorage` only inside `AppLayout` for theme (simplest: **move `ThemeToggle` + theme `useState` together** into `AppLayout` and **remove** theme toggling from root).

## Root cause B: Ant Design style cache / hydration cascade

After A, wrap the **authenticated** tree (or entire `ConfigProvider` children) with Ant Design **`App`** from `antd` (see Ant Design 5 docs) **or** keep `ConfigProvider` and add **`reactStrictMode: false`** for `@vitejs/plugin-react` in [`vite.config.ts`](vite.config.ts) to stop double-mount from amplifying `useInsertionEffect` / style cache issues in dev.

Implement **one** of: **`App` wrapper** (preferred) **or** **StrictMode off**; use both only if still noisy.

## Root cause C: `TRPCClientError: JSON.parse` on `auth.session`

The client is receiving **non-JSON** (commonly **HTML** from a fallback page or an error page). [`getBaseUrl`](src/utils/trpc-provider.tsx) already uses `""` on the client; make the batch URL **explicit** on the client, e.g. **`${window.location.origin}/api/trpc`**, so the request cannot accidentally hit a wrong host/path in edge cases.

**Also verify** [`src/routes/api/trpc.tsx`](src/routes/api/trpc.tsx) is still registered and that **POST** to `/api/trpc` returns JSON in dev (if env/DB fails, fix server error handling separately — but the parse error is almost always **wrong response body type**).

## Implementation order

1. Move **`ThemeToggle`** (and theme state if applicable) from [`__root.tsx`](src/routes/__root.tsx) to [`layout.tsx`](src/components/common/layout.tsx). Ensure **`ConfigProvider` `algorithm`** still matches theme (lift `theming` state to `AppLayout` **or** keep one `ConfigProvider` at root with theme from `localStorage` read only in `AppLayout` via callback — pick the smallest diff: **theme state + ThemeToggle live under `AppLayout`**, and root `ConfigProvider` uses **default algorithm only** _or_ a small `useEffect` in root that reads `localStorage` once — simplest is **move entire theme block to AppLayout** and **wrap only `AppLayout` content** with an inner `ConfigProvider` for dark — that duplicates provider nesting; **cleaner:** keep **single** `ConfigProvider` in `__root` and pass `setTheming` from `AppLayout` via **callback prop** only if needed — actually simplest fix for scope: **only remove ThemeToggle from root** and **mount ThemeToggle inside `AppLayout`**; keep **`useState` theming in `__root`** and pass `setTheme` down via React context **or** props on `AppLayout` — easiest: **export a tiny `ThemeTogglePortal` used only in layout** with `setTheme` from context created in root.

   To avoid scope creep: **create `src/contexts/ThemeContext.tsx`** with `{ theming, setTheming }`, provider in `__root`, consumer in `AppLayout` + `ThemeToggle`. Root `ConfigProvider` reads context... **Context must be inside ConfigProvider** — simpler: **move `useState(theming)` + `ThemeToggle` into `AppLayout`** and **duplicate** `ConfigProvider` only if needed — **simplest path:** **`ConfigProvider` stays in root with `algorithm` from a module-level or `localStorage` sync effect in root** — too hacky.

   **Pragmatic minimal diff:** Keep [`__root.tsx`](src/routes/__root.tsx) `ConfigProvider` + `useState` as today; **delete `ThemeToggle` from root**; **import `ThemeToggle` inside `AppLayout`** and render it fixed position there; **pass `setTheme={setTheming}`** by **lifting state**: change `RootLayout` to pass `setTheming` to children via **`Outlet` context** — TanStack doesn’t pass props to Outlet easily. **Use React context:** `ThemeControlContext` in root file wrapping children with value `setTheming`, `ThemeToggle` in layout consumes it. **Or** colocate: move **`useState` + `ThemeToggle` + `ConfigProvider` theme** entirely into **`layout.tsx`** and **remove theme from root** — then **`__root`** only has `Supabase` + `Trpc` + `Menu` + `Message` + `Outlet` without ConfigProvider theme — **ConfigProvider must wrap app** — **simplest:** wrap **entire** tree in `ConfigProvider` in root with **static** `defaultAlgorithm`; **dark mode only inside app** via second `ConfigProvider` in `AppLayout` — Ant Design supports nesting.

   **Recommended for “don’t think”:** Root: `ConfigProvider` default only, no theme toggle. **`AppLayout`:** inner `ConfigProvider` with `algorithm={dark ? dark : default}` + `ThemeToggle` at bottom. Remove dark from root `useState`.

2. Add **`App`** from `antd` wrapping inner content in root or layout per Ant Design guidance.

3. **`vite.config.ts`:** `reactStrictMode: false`.

4. **`trpc-provider.tsx`:** client URL `typeof window !== 'undefined' ? `${window.location.origin}/api/trpc` : getBaseUrl() + '/api/trpc'` (adjust to match existing `getBaseUrl` string concatenation).

5. **`bun run tsc -b`** and smoke `/login`, `/dashboard`.

```mermaid
flowchart TD
  root["__root: no FloatButton"]
  login["/login minimal tree"]
  app["AppLayout: ThemeToggle + Layout"]
  root --> login
  root --> app
```
