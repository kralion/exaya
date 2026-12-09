## <!-- 8d0e2f61-47c7-4d03-8793-1872c991c1e4 -->

todos:

- id: "swap-bcryptjs"
  content: "Replace bcrypt with bcryptjs in package.json and usuarios.ts; run bun install"
  status: pending
- id: "fix-auth-state-sync"
  content: "Remove useLayoutEffect from auth-state-sync.tsx; use render-time utilsRef sync"
  status: pending
- id: "verify"
  content: "Run tsc and eslint; spot-check dev for SSR + deprecation"
  status: pending
  isProject: false

---

# Remove problematic deps and fix SSR warning

## What is actually causing the issues

| Symptom                                      | Cause                                                                                                                                                                             | Approach                                                                                                                                                                                                                 |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `[DEP0169]` `url.parse`                      | Native **`bcrypt`** loads **`@mapbox/node-pre-gyp`** at import time ([`src/server/api/routers/usuarios.ts`](src/server/api/routers/usuarios.ts) imports `hashSync` from `bcrypt`) | Replace with **`bcryptjs`** (pure JS, same `hashSync` API for this use). Remove **`bcrypt`** and **`@types/bcrypt`** from [`package.json`](package.json); add **`bcryptjs`** + **`@types/bcryptjs`**. Run `bun install`. |
| `useLayoutEffect does nothing on the server` | [`src/utils/auth-state-sync.tsx`](src/utils/auth-state-sync.tsx) uses **`useLayoutEffect`** for ref sync                                                                          | Remove `useLayoutEffect`. Sync with **`utilsRef.current = utils` during render** (or `useEffect([utils])` per prior plan). Keep subscription `useEffect` deps **`[supabase]`** only.                                     |

No separate **files** need to be deleted for this—the problems come from **dependencies** and **two hooks** in existing files. Deleting routers or auth utilities would break the app.

```mermaid
flowchart LR
  subgraph remove [Remove from tree]
    bcryptPkg[bcrypt native]
    nodePreGyp[node-pre-gyp via bcrypt]
  end
  subgraph add [Add]
    bcryptjs[bcryptjs]
  end
  bcryptPkg --> nodePreGyp
  bcryptjs --> usuarios[usuarios.ts placeholder hash]
```

## Code edits (concise)

1. **`package.json`:** Remove `bcrypt`, `@types/bcrypt`. Add `bcryptjs`, `@types/bcryptjs` (dev).
2. **`src/server/api/routers/usuarios.ts`:** `import { hashSync } from "bcryptjs"` (same `PLACEHOLDER_PASSWORD_HASH` line; hash format stays bcrypt-compatible).
3. **`src/utils/auth-state-sync.tsx`:** Delete `useLayoutEffect` import and block; assign `utilsRef.current = utils` after `useRef` init each render; add a **single-line** eslint disable only if `react-hooks/refs` complains (documented “latest ref” pattern).

## Verification

- `bun run tsc -b`, `bun run lint` (or eslint on touched files).
- Dev: no `useLayoutEffect` SSR warning from `AuthStateSync`.
- Optional: `NODE_OPTIONS='--trace-deprecation' bun run dev` + hit a route that loads `usuarios` — DEP0169 from `bcrypt`/`node-pre-gyp` should be gone (any remaining trace would be from another dep).

## Note on placeholder hash

`PLACEHOLDER_PASSWORD_HASH` is only for Prisma’s column; auth is Supabase. After switching to `bcryptjs`, the **string value** of the hash may differ from the old native `bcrypt` output for the same input—**new rows** get the new hash; existing rows keep old values. No migration required unless you rely on bitwise equality of the placeholder (you do not for login).
