# Proposed Controls for Weekly KPI Data

**Status:** Proposal for team discussion. No controls are implemented yet.

## Trip operations

Add controls to the trip row or trip detail in **Programación de viajes**:

- **Registrar salida real** — opens a date/time picker defaulted to the current time and saves `Viaje.salidaReal`. Allow an authorized user to correct the timestamp if it was entered incorrectly.
- **Marcar viaje completado** — records the completion time in `Viaje.completadoAt`. Proposed behavior: enable this only after an actual departure has been recorded, and keep it unavailable for canceled trips.

The punctuality KPI counts departures no more than 15 minutes after the scheduled time as on time; early departures also count as on time.

## Trip expenses

Add a **Gastos** action to the trip row or detail. It opens a list/modal where an authorized user can add and review multiple expenses for the trip.

Each expense uses `GastoViaje` fields:

- Category: `COMBUSTIBLE`, `PEAJES`, `MANTENIMIENTO`, `SALARIO_CONDUCTOR`, or `VARIOS`
- Amount
- Expense date/time (`fechaGasto`, defaulted to now)
- Optional description

Consider allowing corrections or deletion with a confirmation, preserving the original expense date when editing unrelated fields.

## KPI period and calculations

- Current calendar week, Monday through now.
- Revenue: paid tickets by `Boleto.fechaRegistro`; commission remains 15%.
- Costs: expenses by `GastoViaje.fechaGasto`.
- Utilization, punctuality, and completion: non-canceled trips scheduled in the current week-to-date.
- A trip without `salidaReal` does not count in the punctuality denominator. A scheduled trip without `completadoAt` counts as not completed once its scheduled departure is in the period.

## Decisions for the team

1. Which roles may record or correct actual departure/completion times and expenses?
2. Should edits/deletions be allowed, or should corrections be recorded as adjustments for auditability?
3. Should completion be recorded as a one-click current timestamp, or should the user be able to enter/correct the time?
