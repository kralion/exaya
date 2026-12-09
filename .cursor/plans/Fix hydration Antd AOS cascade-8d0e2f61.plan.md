## <!-- 8d0e2f61-47c7-4d03-8793-1872c991c1e4 -->

todos:

- id: "root-wrapper-app"
  content: "\_\_root.tsx: single div between HeadContent/Scripts + wrap tree with antd App inside ConfigProvider"
  status: pending
- id: "vite-strict-off"
  content: "vite.config.ts: @vitejs/plugin-react reactStrictMode: false"
  status: pending
- id: "marketing-auth-defer"
  content: "use-marketing-auth.ts: mounted ref + queueMicrotask + guard all setState paths"
  status: pending
- id: "aos-guard"
  content: "AOS.tsx: rAF + try/catch + document/body guards"
  status: pending
- id: "verify-build"
  content: "tsc + eslint on touched files; manual smoke /, /login, /boletos"
  status: pending
  isProject: false

---

# One-shot fix: hydration + Ant Design + AOS + auth timing

## What is going wrong (single chain)

1. **Hydration fails** (server HTML vs client tree disagree or the client DOM is invalid).
2. React falls back to **client render**; in that broken state **`document.head` / style containers** can be wrong.
3. **Ant Design** (`findStyles`, `useScrollLocker`, `useCompatibleInsertionEffect`) assumes its **CSS-in-JS anchor** exists → `children` of **null** errors.
4. **`Node.appendChild: Cannot have more than one Element child of a Document`** is consistent with React trying to manage **invalid top-level document structure** after a failed hydration / recovery (symptom, not root cause).
5. **`AOS.init`** runs in `useEffect` but still touches **`document.querySelector(...)`** when the tree is unstable → `setAttribute` on null.
6. **`useMarketingAuth`**: `getSession().then` and especially **`onAuthStateChange`** (can fire very early, including `INITIAL_SESSION`) can call **`setState` during the same commit** React warns about as “hasn’t mounted yet” when combined with Strict Mode + router boundaries.

Fixing **hydration + Ant Design root shell + timing** removes the downstream errors together; patching only one layer will keep failing.

---

## 1. Stable single subtree under the root route

In [`src/routes/__root.tsx`](src/routes/__root.tsx), keep **`HeadContent`** and **`Scripts`** where TanStack Start expects them, but wrap **everything between them** in **one** DOM element, e.g. `<div className="min-h-dvh"> … </div>`, so `ConfigProvider` and descendants are not multiple top-level nodes competing with head/script injection behavior.

---

## 2. Ant Design: wrap with `App` inside `ConfigProvider`

Still in [`__root.tsx`](src/routes/__root.tsx), import **`App`** from `antd` and wrap the inner tree:

`ConfigProvider` → **`App`** → existing providers (`SupabaseAuthProvider`, `MenuProvider`, `MessageProvider`, `Notification`, `ThemeToggle`, `Outlet`).

This is the supported pattern in Ant Design 5 for **static context / hooks** and reduces style/runtime edge cases when using `notification.useNotification`, drawers, float buttons, etc.

---

## 3. Turn off React Strict Mode in Vite (dev stability)

In [`vite.config.ts`](vite.config.ts), configure **`@vitejs/plugin-react`** with **`reactStrictMode: false`**.

**Tradeoff:** you lose double-invocation of effects in development (intentional for finding bugs). **Gain:** Ant Design + router + auth listeners stop tripping each other on double mount, which matches your error profile.

---

## 4. `useMarketingAuth`: never setState synchronously from Supabase during effect setup

In [`src/hooks/use-marketing-auth.ts`](src/hooks/use-marketing-auth.ts):

- Use a **`mounted` ref** set `true` only after mount (end of the effect body, or after `queueMicrotask` / `requestAnimationFrame`).
- In **`getSession().then`** and in **`onAuthStateChange`**, **return early** if `!mountedRef.current`.
- Optionally wrap updates in **`queueMicrotask(() => { if (mounted) { … setState } })`** so updates run **after** the current React commit (addresses the “state update on component that hasn’t mounted yet” warning when `INITIAL_SESSION` fires immediately).

Unsubscribe on cleanup and set `mounted` false.

---

## 5. AOS: init only after layout, guarded

In [`src/utils/AOS.tsx`](src/utils/AOS.tsx):

- Keep **`AOS.init` only inside `useEffect`**.
- Wrap in **`requestAnimationFrame`** (or double `requestAnimationFrame`) so the DOM from React is attached.
- **`try/catch`** around `AOS.init`.
- Guard: **`typeof document !== "undefined"`** and **`document.body`** before calling.

This removes `querySelector` / `setAttribute` on null during the post-hydration recovery window.

---

## 6. Verification (after implementation)

- `bun run tsc -b`
- `bunx eslint` on touched files
- Manual: hard refresh `/`, `/login`, `/boletos` — **no** hydration error, **no** Ant Design `findStyles` spam, **no** AOS null DOM errors.

```mermaid
flowchart TD
  root[Root route single div + App shell]
  strict[StrictMode off in Vite]
  auth[Deferred marketing auth setState]
  aos[Deferred guarded AOS init]
  root --> antd[Antd style hooks see stable DOM]
  strict --> antd
  root --> hyd[Hydration matches]
  hyd --> antd
  auth --> warn[No pre-mount setState warnings]
  aos --> dom[No null document queries]
```

---

## If anything still errors (fallback, only if needed)

Add **`StyleProvider`** from **`@ant-design/cssinjs`** with an explicit cache (Ant Design SSR pattern). Only pull this in if steps 1–5 do not clear `findStyles` null — it is more invasive with TanStack Start’s SSR pipeline.
