# Tailwind Removal — Plan

**Goal:** Remove Tailwind CSS entirely and switch the app to Ant Design design tokens (via `ConfigProvider`) + CSS Modules for all styling.

**Affected stack:** Vite + React + TanStack Router + Ant Design v5 + Zustand.

## Current State (what this plan replaces)

| Area | Current mechanism |
|------|-----------------|
| Theme | Custom Zustand store (`src/stores/theme-store.ts`) toggles a `dark` class on `document.documentElement` and persists `defaultAlgorithm` / `dark` to localStorage. Ant design `ConfigProvider` in `src/routes/__root.tsx` already wraps the app but only sets `components`, `token.colorPrimary`, and `algorithm`. |
| Layout colors | Layout/Menu `itemBg`, `headerBg`, `siderBg` derived via `theme.getDesignToken(...)` in `__root.tsx`. |
| Component styles | Ant Design components styled via `ConfigProvider` tokens + inline `style` props + ad-hoc Tailwind classes. |
| Custom CSS | `src/styles/globals.css` uses `@tailwind base/components/utilities` plus hand-written rules (scrollbar, mobile overlay). Login/registro pages use inline Tailwind `className`s heavily. |
| Tailwind config | `tailwind.config.ts`, `postcss.config.cjs`, `prettier.config.cjs` (tailwindcss plugin). |
| Deps | `tailwindcss`, `autoprefixer`, `postcss`, `tailwind-merge`, `clsx`, `tailwindcss-motion` in `package.json`. |

## Desired End State

- **No Tailwind** anywhere: no `@tailwind` directives, no `tailwind.config.ts`, no `postcss.config.cjs` tailwind plugin, no `clsx`/`tailwind-merge` usage for classes, no `tailwindcss-motion`.
- **Theming** driven purely by Ant Design `ConfigProvider` `theme` prop (seed tokens + algorithms), per the [Ant Design Customize Theme docs](https://ant.design/docs/react/customize-theme).
- **Layout/utility styling** via CSS Modules (`*.module.css`) and/or Ant Design `useToken()` design tokens.
- **Dark/light switch** changes the antd `theme` config object passed to `ConfigProvider`, NOT a `dark` class on `<html>`.
- All existing `dark:` Tailwind variants replaced with either:
  - Ant Design dark algorithm tokens, or
  - CSS Module classes scoped per theme (e.g. `.light` / `.dark` wrappers), or
  - inline style derived from `useToken()`.

## Execution Plan (do in order)

### Phase 1 — Theming layer (antd ConfigProvider)

1. **Rewrite `src/stores/theme-store.ts`**
   - Replace `AppTheme = "defaultAlgorithm" | "dark"` with a mode type, e.g. `"light" | "dark"`.
   - Store `themeConfig: ThemeConfig` (import type from `antd`).
   - Derive `themeConfig` from mode:
     - Light: `token: { colorPrimary: "#FAAD14" }`, `algorithm: theme.defaultAlgorithm`, `components: { Layout: {...}, Menu: {...}, Slider: {...} }` (port existing values from `__root.tsx`).
     - Dark: `token: { colorPrimary: "#FAAD14" }`, `algorithm: theme.darkAlgorithm`, same `components`.
   - Keep `setMode(mode)`, `initialize()` (reads localStorage key `theme`).
   - **Remove** `document.documentElement.classList.toggle("dark", ...)` entirely.
   - Keep persistence to localStorage under key `theme`.

2. **Rewrite `src/routes/__root.tsx` `ThemedRoot`**
   - Import `useThemeStore`, read `themeConfig` from store.
   - Pass `theme={themeConfig}` to `ConfigProvider` (keep `locale`, `renderEmpty`).
   - Remove the manual `useMemo` + `getDesignToken` block (tokens now come from the store).
   - Keep `ThemeSync`, `AuthProvider`, `MessageHolder`, `NotificationHolder`, `QueryProvider`.
   - Ensure `theme` is never `undefined` (antd FAQ: pass `{}` instead of undefined to avoid remounts). Initialize store with a default config.

3. **Rewrite `src/utils/theme-sync.tsx`** if needed — call `useThemeStore.getState().initialize()` on mount (already does; keep).

4. **Update `src/components/common/theme-toggle.tsx`**
   - Replace `setTheme("dark" | "defaultAlgorithm")` with `setMode("dark" | "light")`.
   - Keep Sun/Moon icons.

5. **Update `src/features/perfil/components/perfil-drawer.tsx`**
   - Replace `setTheme(...)` with `setMode(...)`.
   - Replace `isDark = theme === "dark"` with `isDark = mode === "dark"`.

### Phase 2 — Remove Tailwind from global CSS

6. **Edit `src/styles/globals.css`**
   - Delete `@tailwind base;`, `@tailwind components;`, `@tailwind utilities;`.
   - Keep hand-written rules (scrollbar, mobile overlay media query) but convert any Tailwind @apply to plain CSS if used.
   - Ensure `body { overflow-x: hidden; }` and scrollbar rules remain.

7. **Delete or gut `tailwind.config.ts`** — remove Tailwind config (content paths, theme, plugins).
8. **Delete or gut `postcss.config.cjs`** — remove Tailwind/Autoprefixer plugins if only used for Tailwind.
9. **Edit `prettier.config.cjs`** — remove `prettier-plugin-tailwindcss` if present.
10. **Uninstall dependencies** (run `bun remove`): `tailwindcss`, `autoprefixer`, `postcss`, `tailwind-merge`, `clsx`, `tailwindcss-motion`. Keep `postcss` only if another tool needs it.

### Phase 3 — Convert components from Tailwind to CSS Modules / antd tokens

**Rule:** Never hand-pick custom colors. Use Ant Design design tokens via `useToken()` from `antd`, or CSS Module variables mapped to antd tokens.

For each file with Tailwind `className`s:

11. **Create a `*.module.css` alongside the component** (e.g. `Component.module.css`). Use scoped class names (`.card`, `.button`, `.tableRow`).
12. **In the component:**
    - Import `import styles from "./Component.module.css"`.
    - Replace Tailwind utility classes with `styles.className`.
    - For colors/spacing/border-radius that must come from the theme, import `{ useToken }` from `antd`, call `const { token } = useToken()`, and apply `token.colorPrimary`, `token.borderRadius`, `token.padding`, etc. via inline `style` or CSS variables.
    - Remove `dark:` variants — handle dark mode via antd tokens (the `ConfigProvider` algorithm already changes tokens) or via CSS Module wrapper classes (`.dark .card`) driven by a theme class on a high-level element if absolutely necessary. Prefer antd tokens.
13. **Delete the old `className` Tailwind strings.**

**Files known to contain Tailwind (audit first, convert all):**
- `src/components/common/footer.tsx` — `bg-zinc-100`, `dark:bg-zinc-950`, `text-zinc-600`, `dark:text-zinc-400`, `border-gray-200`, etc.
- `src/components/common/layout.tsx` — `flex`, `items-center`, `gap-2`, `w-8`, `h-8`, `rounded`, `hover:bg-gray-100`, `text-xl`, `font-bold`, etc. (plus Ant Design Layout/Sider).
- `src/components/common/session-info.tsx` — check for Tailwind.
- `src/components/common/empty.tsx` — check.
- `src/components/common/not-found.tsx` — check.
- `src/components/common/data-table.tsx` — check.
- `src/components/common/table-toolbar.tsx`, `table-actions.tsx`, `confirm-delete.ts`, `contact-form.tsx` — check.
- `src/components/skeletons/*.tsx` — `grid`, `gap-4`, `rounded-lg`, `border`, `border-gray-200`, `p-6`, `bg-gray-100`, `dark:bg-gray-800`, `text-gray-500`, `dark:text-gray-400`, etc.
- `src/components/ui/features/card.tsx` — check.
- `src/routes/login.tsx` — `bg-white`, `dark:bg-black`, `min-h-screen`, `flex-col`, `items-center`, `justify-center`, `p-6`, etc.
- `src/routes/registro.tsx` — `bg-white`, `dark:bg-black`, `flex`, `min-h-screen`, etc.
- All `src/features/**/components/*.tsx` — convert each (cards, tables, modals, drawers, sheets, etc.).
  - Examples seen: `contable-card.tsx` (`shadow-md`, `hover:shadow-lg`, `dark:hover:bg-black/50`), `perfil-drawer.tsx`, `comprar-pasaje-modal.tsx`, `registrar-pasaje-modal.tsx`, `pasajes-table.tsx`, `control-pane-card.tsx`, `programacion-viajes-table.tsx`, `asistente-sheet.tsx`, `parcel-ticket.tsx`, etc.

**Conversion pattern example (Before → After):**

```tsx
// Before
<div className="flex items-center justify-between p-4 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg shadow">
  <span className="text-zinc-600 dark:text-zinc-400 font-medium">Label</span>
  <Button type="primary">Action</Button>
</div>

// After
import styles from "./Component.module.css";
import { useToken } from "antd";
// ...
const { token } = useToken();
return (
  <div className={styles.card}>
    <span className={styles.label}>Label</span>
    <Button type="primary">Action</Button>
  </div>
);

// Component.module.css
.card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem;
  border: 1px solid token.colorBorder;  /* not valid in plain CSS; see note below */
  border-radius: token.borderRadius;    /* not valid in plain CSS */
}
```

**Important:** Plain CSS Modules cannot reference JS `token` values directly. Two supported approaches:

- **Approach A (preferred for theme-driven values):** Apply theme-derived values via inline `style` in the component, and use CSS Modules only for layout (flex, grid, spacing that doesn't change with theme).
  ```tsx
  <div className={styles.card} style={{ borderColor: token.colorBorder, backgroundColor: token.colorBgContainer }}>
  ```

- **Approach B (for structural only):** CSS Modules for `display`, `padding`, `margin`, `flex`, `border-width`, `border-radius` if you hardcode radii (avoid hardcoding colors).

Do **not** invent custom colors (`#f77810`, `#00b96b`, etc.) outside `token.colorPrimary` or existing antd seed tokens. If a brand color is needed, add it as a seed token in the theme store, not as a hardcoded hex in CSS.

### Phase 4 — Ant Design static methods context (warning from docs)

Ant Design docs warn: `ConfigProvider` does **not** affect static methods (`message.xxx`, `Modal.xxx`, `notification.xxx`) because they render outside the context. If the app uses `message`, `Modal`, `notification` static methods and needs theming context, switch to `message.useMessage`, `Modal.useModal`, `notification.useNotification`, or wrap with `App` component. Audit `src/utils/`, `src/hooks/`, `src/features/` for static method usage and update where theming matters.

### Phase 5 — Verification

1. `bun run typecheck` — should pass with no `clsx`/`tailwind-merge` imports and correct `ThemeConfig` types.
2. `bun run lint` — no unresolved imports.
3. Visual check: light/dark toggle still switches antd component themes (buttons, inputs, modals, tables, menus).
4. Confirm no `className` contains Tailwind utilities (`bg-`, `text-`, `p-`, `m-`, `flex`, `dark:`, `hover:`, etc.). Run a grep:
   ```
   grep -rn "className=\"" src/ | grep -E "bg-|text-|p-|m-|flex|dark:|hover:|border-|rounded|shadow|grid|items-|justify-|w-|h-|font-|leading-|tracking-|space-|divide-|ring-|blur-|backdrop-|motion-" 
   ```
   Should return zero results.
5. Confirm `tailwind.config.ts`, `postcss.config.cjs` no longer reference Tailwind.
6. Confirm `package.json` no longer lists `tailwindcss`, `autoprefixer`, `tailwind-merge`, `clsx`, `tailwindcss-motion`.

## Files to touch (definitive list)

**Core theming:**
- `src/stores/theme-store.ts` — rewrite mode + ThemeConfig
- `src/routes/__root.tsx` — pass themeConfig to ConfigProvider
- `src/utils/theme-sync.tsx` — likely unchanged, verify
- `src/components/common/theme-toggle.tsx` — use setMode
- `src/features/perfil/components/perfil-drawer.tsx` — use setMode

**CSS cleanup:**
- `src/styles/globals.css` — remove @tailwind, keep custom rules
- `tailwind.config.ts` — delete or empty
- `postcss.config.cjs` — remove Tailwind plugins
- `prettier.config.cjs` — remove tailwind plugin
- `package.json` — remove Tailwind deps

**Component conversion (audit + convert each):**
- `src/components/common/footer.tsx`
- `src/components/common/layout.tsx`
- `src/components/common/session-info.tsx`
- `src/components/common/empty.tsx`
- `src/components/common/not-found.tsx`
- `src/components/common/data-table.tsx`
- `src/components/common/table-toolbar.tsx`
- `src/components/common/table-actions.tsx`
- `src/components/common/contact-form.tsx`
- `src/components/common/confirm-delete.ts`
- `src/components/skeletons/*.tsx` (all files)
- `src/components/ui/features/card.tsx`
- `src/routes/login.tsx`
- `src/routes/registro.tsx`
- All `src/features/**/components/*.tsx`

## Assumptions / risks

- The brand primary color stays `#FAAD14` (currently used). If it changes, update the theme store seed token only.
- Removing the `dark` class on `<html>` means any Tailwind `dark:` variants vanish. Since Tailwind is being removed, this is intended; all dark styling must come from antd `darkAlgorithm` tokens or CSS Modules.
- Static antd methods (`message`, `Modal`, `notification`) will not pick up `ConfigProvider` theme unless switched to hook-based APIs (see Phase 4).
- This is a large, multi-file change. Execute phase by phase and typecheck after Phase 1 before converting components.
