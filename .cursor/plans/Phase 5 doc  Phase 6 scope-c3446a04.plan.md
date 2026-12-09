## <!-- c3446a04-41ae-4c3d-a757-dbfd4f24be49 -->

todos:

- id: "doc-phase5-6"
  content: "Update tanstack-start-migration.md: Phase 5 ✅, Phase 6 title + remove Vitest bullet + optional out-of-scope note"
  status: pending
- id: "rules-commands"
  content: "Remove bun run test from .cursor/rules/commands.md and .clinerules/commands.md"
  status: pending
- id: "optional-eslint"
  content: "Optionally drop coverage/\*\* from eslint.config.js ignores"
  status: pending
  isProject: false

---

# Phase 5 marking + Phase 6 without testing

## Current state

- [`docs/tanstack-start-migration.md`](docs/tanstack-start-migration.md): Phase 5 heading lacks the **✅** used on Phases 0–4; Phase 6 still lists an open Vitest todo.
- [`package.json`](package.json): No `vitest`, `jest`, `@testing-library/*`, or `test` script—nothing to uninstall.
- No `*.test.*` / `*.spec.*` files under `src/`.
- [`.cursor/rules/commands.md`](.cursor/rules/commands.md) and [`.clinerules/commands.md`](.clinerules/commands.md) list `bun run test` under “Only when explicitly asked,” but that script does not exist—stale reference.

## Edits (when you exit plan mode and approve execution)

### 1. Migration doc

File: [`docs/tanstack-start-migration.md`](docs/tanstack-start-migration.md)

- Set heading to **`### Phase 5 — Next-specific cleanup ✅`** (align with earlier phases).
- Rename **`### Phase 6 — Prisma, tests, lint`** → **`### Phase 6 — Prisma, lint`** (or similar—no “tests” in the title).
- **Remove** the bullet: `- [ ] Restore **Vitest** (or chosen runner) and TS path aliases for the new layout.`
  - Optional one-line note under Phase 6: automated unit/integration tests are **out of scope** for this repo (so the doc does not invite Vitest again later).
- Keep the existing ESLint bullet as **done** `[x]`.
- Adjust the bottom “_Last updated_” line if it should mention Phase 5 heading ✅ for consistency (optional wording tweak only).

### 2. Remove stale “test” command references

- Remove **`bun run test`** from both [`.cursor/rules/commands.md`](.cursor/rules/commands.md) and [`.clinerules/commands.md`](.clinerules/commands.md) (or replace with a short note that there is no test script—removal is cleaner).

### 3. Optional cleanup (low value)

- [`eslint.config.js`](eslint.config.js) ignores **`coverage/**`\*\*—harmless; can delete that ignore entry since no coverage tool is used, or leave as-is.

## Out of scope (per your request)

- Do **not** add Vitest, Jest, Playwright, or any test scripts.
- Do **not** add TS path aliases “for tests”—existing `@/*` in [`tsconfig.json`](tsconfig.json) is already sufficient for the app.

## Verification after edits

- Grep repo for `vitest` / `bun run test`—should be clean or only intentional prose.
- No dependency or script changes required unless you want the optional `coverage/**` eslint ignore removed.
