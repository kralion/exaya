## <!-- 8d0e2f61-47c7-4d03-8793-1872c991c1e4 -->

todos:

- id: "trace-deprecation"
  content: "Document/trace DEP0169 with NODE_OPTIONS=--trace-deprecation; note upstream package from stack"
  status: pending
- id: "not-found-ui"
  content: "Add notFoundComponent on root route (+ optional defaultNotFoundComponent in router.tsx)"
  status: pending
- id: "hydration-marketing-nav"
  content: "Fix landing hydration — pick one (see §3): (a) useHasMounted gate on session UI, OR (c) static nav only (no session branches in landing-layout + mobilenav)"
  status: pending
  isProject: false

---

# Fix dev warnings: deprecation, notFound, hydration

## 1. `[DEP0169] url.parse()` (dependency, not your app code)

This warning comes from **some dependency** calling Node’s legacy `url.parse()`. Your application source does not need to change until you know **which** package triggers it.

**Action (diagnostic only):** run dev with tracing (when you execute locally):

`NODE_OPTIONS='--trace-deprecation' bun run dev`

Inspect the stack: the first frames **outside** `node:internal` usually name the package (e.g. tooling in `nitro`, `vite`, an older transitive dep). **Remediation:** bump that package when a fix exists, or track an upstream issue; Node does not CVE this API, so it is noisy but not an emergency.

---

## 2. TanStack Router: `notFoundComponent` on `__root__`

The warning is accurate: something produced a `notFoundError` at the root (e.g. unknown path, or a loader/`notFound()` call), but neither **`notFoundComponent`** on the root route nor **`defaultNotFoundComponent`** on the router is set.

**Change [`src/routes/__root.tsx`](src/routes/__root.tsx):** extend `createRootRoute({ ... })` with a **`notFoundComponent`** (and optionally a small dedicated component in e.g. `src/components/common/not-found.tsx` if you want a single-purpose file per your conventions). Reuse existing primitives only: Ant Design + `Link` from `@tanstack/react-router`, no custom styling beyond defaults.

**Optional hardening [`src/router.tsx`](src/router.tsx):** pass **`defaultNotFoundComponent`** into `createTanStackRouter({ ... })` as a fallback for any route that throws not-found without a local component.

---

## 3. Hydration: session-dependent UI — no “SSR prefetch” required

**Clarification:** The fix is **not** “implement heavy SSR data loading.” TanStack Start still **server-renders** the React tree; the bug is simply that **server HTML** and **the client’s first render** must agree. You fix that by making the auth-dependent markup identical on both until it is safe to diverge (after mount or after explicit dehydration — we are **not** doing dehydration for this).

**Root cause:** [`src/components/landing/landing-layout.tsx`](src/components/landing/landing-layout.tsx) and [`src/components/ui/landingpage/mobilenav.tsx`](src/components/ui/landingpage/mobilenav.tsx) branch on `useSession()` → React Query `data`. SSR and the client’s first paint often disagree on that `data`, so one side shows **“Iniciar Sesión”** and the other **“Ir al Dashboard”** → hydration mismatch.

### 3a. Minimal fix (still recommended as smallest diff)

- Add `useHasMounted` (or similar) in **`src/hooks/`** and gate **only** the session-dependent fragments.
- **SSR + first client render:** same placeholder (stable layout).
- **After mount:** show real session UI.

### 3b. Zustand — simpler for **client** architecture, not a free pass for hydration

**You’re not wrong** that a **Zustand store** can be simpler than scattering `useSession()` / React Query everywhere: one place to read `session`, subscribe to changes, optional derived flags, etc.

**But:** moving session into Zustand **does not automatically** fix hydration:

- On the server, the store has no `localStorage`; it should start from a **defined default** (e.g. `null` / `unknown`).
- If you add **`persist`** to Zustand and rehydrate from `localStorage` **before** the first paint, you can make hydration **worse** (server renders logged-out, client reads logged-in from disk).
- So you still need one of: **(a)** gate auth UI until after mount, **(b)** no persist for auth slice, or **(c)** careful rehydration timing — same rules as today.

**If you adopt Zustand:** treat tRPC `auth.session` (and/or `SupabaseAuthProvider` / `onAuthStateChange`) as the **source of truth** that **writes** into the store; components read the store. That is an architectural refactor (new dep, sync logic, update `use-session` consumers). It is **optional** for fixing the warning; the **gate** is the minimal fix.

### 3c. “Just remove the Dashboard button” — works only if you remove **all** session branching on the marketing shell

**Idea:** Stop asking “am I logged in?” on the homepage header — always show the same thing (e.g. only **“Iniciar Sesión”** → `/login`). Less code paths, no gate needed **for that UI**.

**Critical detail:** The mismatch is not only the desktop “Ir al Dashboard” link. [`mobilenav.tsx`](src/components/ui/landingpage/mobilenav.tsx) uses the same `session ? "Dashboard" : "Iniciar Sesión"` pattern in the drawer. **Removing only the desktop button does not fix hydration** — you must make **desktop + mobile** consistent (no `useSession`-based branching there), or the warning can remain.

**Tradeoff:** Logged-in users no longer get a one-click “go to app” from the landing page (they can still open `/dashboard` directly or use bookmarks).

**Scope:** This is **editing** [`landing-layout.tsx`](src/components/landing/landing-layout.tsx) and [`mobilenav.tsx`](src/components/ui/landingpage/mobilenav.tsx) (drop `useSession` / conditional CTA), not deleting whole files unless something becomes unused project-wide.

**Follow-up if issues remain:** [`src/shared/auth/require-auth.tsx`](src/shared/auth/require-auth.tsx) returns `null` while loading; if mismatches persist on **`/_app`** routes, use a **stable loading shell** instead of `null`.

---

## Verification (after implementation)

- Reload `/`, `/login`, and a protected `/_app` route while logged in and logged out: **no hydration warning** in the console.
- Hit a **non-existent path**: you should see your **not-found** UI, not TanStack’s generic `<p>Not Found</p>` warning.
- Re-run with `--trace-deprecation` once to confirm where `url.parse` originates for future dependency bumps.

```mermaid
flowchart LR
  subgraph before [Before mount]
    SSR[SSR HTML]
    FirstClient[First client render]
    SSR --> Match[Must match]
    FirstClient --> Match
  end
  subgraph after [After mount]
    Effect[useEffect mounted]
    Effect --> SessionUI[Session-dependent links]
  end
```
