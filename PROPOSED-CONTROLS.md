# Proposed Controls for Weekly KPI Data

**Status:** Proposal for team discussion. No controls are implemented yet.

## The tables these controls write to

Names are the real ones: lowercase tables, `snake_case` columns, no ORM in front of them
(PostgREST, see AGENTS §Stack).

| Table | Columns the controls touch | Notes |
| --- | --- | --- |
| `viajes` | `salida_real`, `completado_at`, `estado` | both timestamps nullable, `timestamp without time zone` |
| `gastos_viaje` | `viaje_id`, `categoria`, `monto`, `fecha_gasto`, `descripcion` | one row per expense; already read by the dashboard KPIs, no UI yet |

Read-only inputs of the KPIs, for the formulas below: `boletos.estado` (`DISPONIBLE`,
`RESERVADO`, `PAGADO`), `boletos.precio`, `boletos.fecha_registro`,
`buses.asientos` and `viajes.estado` (`DISPONIBLE`, `CANCELADO`, `LLENO`).

### Writes

- `id` is `bigint generated always as identity` in every table: the payload never carries
  it, and the new row is read back (`.insert({...}).select("id").single()`) or the list is
  invalidated with `qk`.
- `tenant_id` defaults to `current_tenant_id()` and `created_at` to `now()`: the client does
  not send them.
- `salida_real`, `completado_at` and `fecha_gasto` are wall clock (Lima), like `salida`.
  Write them through `toWallClock()` (`lib/supabase/dates.ts`); `toISOString()` would move
  the value 5 hours.
- No triggers or series are involved in `gastos_viaje`: `serie`/`numero` belong to
  `boletos` and `encomiendas` only.

## Trip operations

Add controls to the trip row or trip detail in **Programación de viajes**
(`features/boletos/components/boletos-table.tsx`, and the same actions inside the manifest
drawer):

- **Registrar salida real** — writes `viajes.salida_real`, defaulted to now, editable so an
  authorized user can correct it afterwards (correction = new value, or `null` to undo).
- **Marcar viaje completado** — writes `viajes.completado_at`. Proposed: only when
  `salida_real` is not null, and never on a `CANCELADO` trip.
- **Cancelar viaje** — writes `viajes.estado = 'CANCELADO'`. Missing today, and it matters:
  `viaje-form.tsx` always submits `estado: "DISPONIBLE"`, so editing a trip would silently
  reactivate a cancelled one. If a cancel control is added, the form must stop forcing the
  value on update, and the departure/completion controls must be disabled for it.

The punctuality KPI counts departures no more than 15 minutes after the scheduled time as on
time; early departures also count as on time.

Suggested path, matching the feature layout: `marcarSalidaReal()`, `marcarCompletado()` and
`marcarCancelado()` in `shared/api/viajes/db.ts` (a `patch` on `viajes` by `id`), hooks in
`shared/api/viajes/queries.ts` invalidating `qk.viajes.all`, and the role gate in the
component (`esAdministrador()`, `ADMIN`/`OWNER`).

## Trip expenses

Add a **Gastos** action to the trip row or detail. It opens a list/modal where an authorized
user can add and review the expenses of that trip, one `gastos_viaje` row each:

- `categoria` — a `text` column: the generated types expose no enum for it, so confirm
  whether a `CHECK` restricts the values. Suggested constants in the app:
  `COMBUSTIBLE`, `PEAJES`, `MANTENIMIENTO`, `SALARIO_CONDUCTOR`, `VARIOS`.
- `monto` — amount.
- `fecha_gasto` — defaults to now, editable when an expense is entered late.
- `descripcion` — optional.
- `viaje_id` — the FK, taken from the trip the action was opened from.

Allow corrections and deletion with a confirmation, keeping the original `fecha_gasto` when an
unrelated field is edited. Note that `gastos_viaje` also feeds the accountant export
(`PROPOSED-EXPORTS.md`), so the categories chosen here become columns there.

## KPI period and calculations

As implemented in `features/dashboard/api/db.ts` and `features/dashboard/api/services.ts`:

- Period: current calendar week, Monday 00:00 through now, on `viajes.salida`,
  `boletos.fecha_registro` and `gastos_viaje.fecha_gasto`.
- Trips in play: `viajes.estado <> 'CANCELADO'` scheduled inside the period.
- Revenue: `sum(boletos.precio)` where `boletos.estado = 'PAGADO'`.
- Costs: `sum(gastos_viaje.monto)`.
- Commission: 15 % (`× 0.85`), hardcoded today in `services.ts` — should become one
  constant.
- Utilization: paid tickets / `buses.asientos` of those trips.
- Punctuality: `salida_real − salida ≤ 15 min`, over the trips with `salida_real`;
  a trip without it stays out of the denominator.
- Completion: trips with `completado_at` set / the trips in play. A scheduled trip without
  `completado_at` counts as not completed once its departure is in the period.

## Decisions for the team

1. Which roles may record or correct `salida_real`, `completado_at` and expenses: `ADMIN` /
   `OWNER` only, or also the user who operates the trip? ANSWER (Every authenticated user can modify those values)
2. Should corrections overwrite the columns, or be recorded as adjustments? `viajes` has only
   `created_at` (no `updated_at`, no audit table), so today nothing says who changed a
   timestamp. ANSWER (Overwrite)
3. One-click current time, or a picker the user can adjust — for both `salida_real` and
   `completado_at`? ANSWER (One click current time is way better)
4. Is `gastos_viaje.categoria` constrained in the database, and are all five suggested
   values in scope? Is `monto` an integer in soles, like `boletos.precio`? ANSWER (Not constrained)
5. Should a `CANCELADO` trip keep its `salida_real`/`completado_at` values (proposed: keep
   them, exclude the trip from the KPIs by `estado`), and should cancelling be reversible? ANSWER(keep them, and exclude from the kpis by estado, cancelling should be reversible)
