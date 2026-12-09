## <!-- 8d0e2f61-47c7-4d03-8793-1872c991c1e4 -->

todos:

- id: "capture-console-network"
  content: "Reproduce with DevTools open (Preserve log + Network); note first red error and /api/trpc behavior"
  status: pending
- id: "trace-dep0169"
  content: "Run dev with NODE_OPTIONS=--trace-deprecation; record which dependency calls url.parse"
  status: pending
- id: "isolate-hotspots"
  content: "If loop: inspect AuthStateSync + session query; if long tasks: video-background; if env: VITE_APP_URL + getBaseUrl"
  status: pending
- id: "apply-targeted-fix"
  content: "Implement fix only for confirmed root cause (auth debounce, video preload, env, or dep upgrade)"
  status: pending
  isProject: false

---

# Diagnose blank freeze vs DEP0169

## Why the deprecation is probably not the freeze

`[DEP0169]` is printed by **Node** when some **server-side** dependency calls legacy `url.parse()`. It appears once at process startup or when that code path runs. It does **not** run inside the browser tab, so it is **very unlikely** to cause a **frozen blank page** in Chrome/Safari. The freeze is almost certainly **client-side JavaScript** (infinite render/update loop, a synchronous hang, or React unmounting the tree after an error).

Use **`NODE_OPTIONS='--trace-deprecation' bun run dev`** only to learn **which package** logs DEP0169 (upgrade or ignore later). Do not expect that trace to explain the blank UI.

---

## Phase A — Capture what fails in the browser (before changing code)

Do these **before** the page goes blank (open DevTools first):

1. **Console:** Enable “Preserve log”. Reload. Look for **red errors** (hydration, “Maximum update depth exceeded”, uncaught promise, chunk load failure).
2. **Network:** Watch `/api/trpc` (and any Supabase calls). A **stuck pending** request or **retry storm** can correlate with “~2s then bad state”.
3. **Performance** (Chrome): Start recording, reload until freeze; stop and inspect **long tasks** and **repeated scripting** (indicates a loop).

If the tab is already unusable: try **another browser profile / incognito** (rules out extensions) or attach **remote debugging** so DevTools stays usable.

---

## Phase B — Likely hotspots in this repo (inspect next)

These are the best first code suspects; none are confirmed until Phase A confirms.

| Area                              | File(s)                                                                                    | Why                                                                                                                                                                                                                                                                            |
| --------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Auth invalidate loop              | [`src/utils/auth-state-sync.tsx`](src/utils/auth-state-sync.tsx)                           | `onAuthStateChange` → `utils.auth.session.invalidate()` on **every** event. If Supabase fires repeatedly or interacts badly with React Query refetch, you can get a **tight invalidate/refetch loop** (tab feels frozen).                                                      |
| tRPC base URL on server vs client | [`src/utils/trpc-provider.tsx`](src/utils/trpc-provider.tsx) (`getBaseUrl`)                | Client uses relative `""`; SSR uses `import.meta.env.VITE_APP_URL`. If misconfigured in dev, SSR fetches can fail or hit the wrong host; usually errors, not freeze—but worth aligning with env docs ([`docs/tanstack-start-migration.md`](docs/tanstack-start-migration.md)). |
| Heavy media                       | [`src/components/common/video-background.tsx`](src/components/common/video-background.tsx) | Large autoplay video can **block the main thread** during decode on slower machines (feels like freeze). Test by temporarily removing the `<video>` in a branch to see if freeze disappears.                                                                                   |

```mermaid
flowchart TD
  subgraph unlikely [Unlikely freeze cause]
    DepNode[Node DEP0169 stderr]
  end
  subgraph likely [Likely freeze causes]
    Loop[Auth invalidate plus RQ refetch loop]
    Media[Video decode main thread block]
    Error[Uncaught error then blank tree]
  end
```

---

## Phase C — Targeted fixes (only after Phase A/B pin the cause)

Examples (pick based on evidence):

- **If console shows “Maximum update depth” or runaway renders:** narrow `AuthStateSync` (e.g. ignore redundant events, debounce `invalidate`, or stabilize `useEffect` dependencies if `utils` identity churns).
- **If Performance shows long video task:** lazy-load video, `preload="none"`, or remove autoplay for dev.
- **If tRPC errors / wrong host:** ensure local `.env` has correct `VITE_APP_URL` for dev (see [`src/env.mjs`](src/env.mjs) / migration doc).
- **DEP0169 only:** upgrade the traced dependency or accept the warning until upstream fixes.

---

## What to report back for a precise patch

Minimal facts that unlock a one-shot code fix:

1. **Exact console error text** (first red line) before blank.
2. Whether **`/api/trpc`** requests complete or repeat infinitely (Network).
3. Output of **`--trace-deprecation`** (package name + file), if you still want to silence DEP0169 separately.
