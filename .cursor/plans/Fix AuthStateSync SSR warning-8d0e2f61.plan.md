## <!-- 8d0e2f61-47c7-4d03-8793-1872c991c1e4 -->

todos:

- id: "auth-sync-ref"
  content: "Remove useLayoutEffect from auth-state-sync.tsx; sync utilsRef via render-time assignment (Option A) or useEffect([utils]) (Option B); fix lint if needed"
  status: pending
- id: "verify-ssr-clean"
  content: "Run tsc and eslint; confirm SSR no longer logs useLayoutEffect warning"
  status: pending
  isProject: false

---

# Fix `useLayoutEffect` SSR warning in `AuthStateSync`

## What’s wrong

[`src/utils/auth-state-sync.tsx`](src/utils/auth-state-sync.tsx) uses **`useLayoutEffect`** to assign `utilsRef.current = utils`. On the **server**, `useLayoutEffect` does not run; React still **warns** because this hook is intended for synchronous layout work and is not safe for universal components (see stack: `StartServer` → `AuthStateSync`).

This is **unrelated** to DEP0169 (`url.parse` via `bcrypt` / `@mapbox/node-pre-gyp`), which remains a **Node stderr** deprecation.

## Intended behavior to preserve

- **Single** `onAuthStateChange` subscription, `useEffect` deps **`[supabase]` only** (avoids subscribe/unsubscribe thrash from changing `utils`).
- Callback must always call the **latest** `utils.auth.session.invalidate()`.

## Implementation (small change)

**Option A (preferred, minimal):** After `const utils = api.useUtils()`, keep `const utilsRef = useRef(utils)` and add **`utilsRef.current = utils` on every render** (standard React pattern for “latest value in a ref”). Remove `useLayoutEffect` entirely.

- If ESLint flags “ref during render” (`react-hooks/refs` / `refs`), add a **one-line** `eslint-disable-next-line` with a short comment pointing to the “latest ref” pattern—this is narrower than bringing back `useLayoutEffect`.

**Option B:** Replace `useLayoutEffect` with **`useEffect(() => { utilsRef.current = utils; }, [utils])`**. No SSR warning from `useLayoutEffect`; `useEffect` does not run on the server. Slightly more async than Option A but acceptable here because invalidation does not need to run before first paint.

Pick **Option A** unless the linter blocks it without a disable.

## DEP0169 (separate)

No code change required for correctness. The trace already points at **`bcrypt` → `@mapbox/node-pre-gyp`**. Mitigations (optional, later): upgrade/replace `bcrypt`, dynamic-import password hashing only on server routes, or tolerate the warning until upstream fixes.

## Verification

- Run dev / SSR path: **no** `useLayoutEffect does nothing on the server` warning from `AuthStateSync`.
- `bun run tsc -b` and eslint on the touched file.
