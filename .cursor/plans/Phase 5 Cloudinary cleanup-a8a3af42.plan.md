## <!-- a8a3af42-b762-4ee0-b749-c63c328086db -->

todos:

- id: "shared-cloudinary"
  content: "Add src/shared/cloudinary/: script loader, CloudinaryUploadWidget, default options, types, preview component"
  status: pending
- id: "wire-forms"
  content: "Migrate conductor-form, bus-form, usuario-form; fix conductor setSource useEffect bug"
  status: pending
- id: "deps-docs"
  content: "Remove next-cloudinary from package.json, bun install, update docs/tanstack-start-migration.md"
  status: pending
- id: "verify"
  content: "Run bun run tsc -b and bun run lint"
  status: pending
  isProject: false

---

# Phase 5: Replace `next-cloudinary`

## Current state

- [`docs/tanstack-start-migration.md`](docs/tanstack-start-migration.md) already treats **Next.js imports in `src/`** as done; there are **no** `from "next/..."` imports under `src/`.
- **`next-cloudinary`** remains in [`package.json`](package.json) and is imported only from:
  - [`src/components/ui/programacion/conductor-form.tsx`](src/components/ui/programacion/conductor-form.tsx)
  - [`src/components/ui/programacion/bus-form.tsx`](src/components/ui/programacion/bus-form.tsx)
  - [`src/components/ui/administracion/usuario-form.tsx`](src/components/ui/administracion/usuario-form.tsx)
- All three use **`CldUploadWidget`** (same `uploadPreset`, `cloudName` from `import.meta.env.VITE_CLOUDINARY_CLOUD_NAME`, nearly identical Spanish `options`) and **`CldImage`** for preview where `src` is a full **`secure_url`** (string from upload or DB).

## Approach

1. **Shared upload widget (no Next)** — Add **`src/shared/cloudinary/`** (single responsibility; keeps components dumb):

   - **`load-cloudinary-script.ts`** — Idempotent dynamic load of Cloudinary’s global upload-widget script (single URL used across the app), resolve when `window.cloudinary` is available.
   - **`cloudinary-upload-widget.tsx`** — Client-only React wrapper that:
     - On mount, loads the script, calls `cloudinary.createUploadWidget({ cloudName, uploadPreset, ...options }, callback)`.
     - Maps the widget callback to an **`onSuccess`** prop when the event is success and `result.info.secure_url` exists (same guard as today).
     - Exposes **`children({ open })`** matching current usage (`open()` to show the widget).
     - Cleans up / destroys the widget on unmount if the API supports it.
   - **`upload-widget-default-options.ts`** — Export the shared **`options`** object (folder `exaya`, `ml_default` preset reference stays in the wrapper props, Spanish `text`, `sources`, `maxImageFileSize`, etc.) so the three forms do not duplicate ~60 lines each.
   - **`types.ts`** — Minimal types for the callback payload / `secure_url` (avoid relying on `next-cloudinary` types).
   - **`vite-env.d.ts`** — Extend `Window` with an optional `cloudinary` for the global (or use a narrow interface).

2. **Preview** — Replace **`CldImage`** with a small **`CloudinaryPhotoPreview`** (or inline `<img>`) in **`src/shared/cloudinary/`** that takes **`src`**, **`alt`**, and passes through **`className`** / dimensions. Today’s values are fixed (`width`/`height` 100, same border classes); keep behavior identical.

3. **Update the three forms** — Swap imports from `"next-cloudinary"` to `@/shared/cloudinary/...`. Pass **`cloudName: import.meta.env.VITE_CLOUDINARY_CLOUD_NAME`**, **`uploadPreset="ml_default"`**, shared default **`options`**, and the same **`onSuccess` → `setSource`** logic. **Usuario** form: preserve the commented `disabled` behavior difference on the button (no behavior change).

4. **Bugfix while touching conductor form** — In [`conductor-form.tsx`](src/components/ui/programacion/conductor-form.tsx) `useEffect` (~line 170), `foto: setSource(...)` inside `setFieldsValue` is incorrect (`setSource` returns `void`). Replace with **`setSource(conductorSingle?.response?.foto)`** (or equivalent) and **remove** `foto` from `setFieldsValue` unless there is a real `name="foto"` field (there is not).

5. **Dependencies** — Remove **`next-cloudinary`** from [`package.json`](package.json) and run **`bun install`** so [`bun.lock`](bun.lock) updates.

6. **Docs** — Update [`docs/tanstack-start-migration.md`](docs/tanstack-start-migration.md): mark the optional Phase 5 **`next-cloudinary`** line as done; adjust the “Current stack” / risks lines that still say **`next-cloudinary` kept** if they are no longer accurate.

## Verification (after implementation)

- **`bun run tsc -b`** (or project’s existing `tsc` check) and **`bun run lint`**.
- Manually smoke-test each modal: open upload, complete upload, confirm preview and saved **`secure_url`** still flow to mutations (no API changes).

## Risk note

The exact global script URL and `createUploadWidget` options shape must match Cloudinary’s **Upload Widget v2** (what `next-cloudinary` wraps). If the first script URL fails in dev, switch to the URL documented for the same widget version—this is a one-line fix in the loader module.
