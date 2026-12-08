-- 10 — Fuentes de datos para KPIs semanales del dashboard.
--
-- Requiere 07_tenants.sql y 08_tenant_rls.sql aplicados.
-- Re-ejecutable. Después de aplicarlo, regenerar src/types/public.types.ts.
--
-- Agrega a Viaje los eventos reales que permiten medir puntualidad y finalización.
-- GastoViaje registra gastos reales por categoría y viaje; se mantiene separada de
-- Viaje porque cada viaje puede tener múltiples gastos.
--
-- La comisión del 15% se mantiene como regla de negocio en la aplicación.

begin;

-- Eventos operativos. `salida` sigue siendo la hora programada.
alter table "Viaje"
  add column if not exists "salidaReal" timestamp(3),
  add column if not exists "completadoAt" timestamp(3);

-- Un índice único compuesto permite validar que cada gasto y su viaje pertenecen al
-- mismo tenant, aunque Viaje.id ya sea globalmente único.
create unique index if not exists "Viaje_id_tenantId_key"
  on "Viaje" (id, "tenantId");

create table if not exists public."GastoViaje" (
  id text primary key,
  "viajeId" text not null,
  "tenantId" text not null default public.current_tenant_id(),
  categoria text not null,
  monto numeric(12, 2) not null,
  "fechaGasto" timestamp(3) not null default (now() at time zone 'utc')::timestamp(3),
  descripcion text,
  constraint "GastoViaje_categoria_valida"
    check (categoria in ('COMBUSTIBLE', 'PEAJES', 'MANTENIMIENTO', 'SALARIO_CONDUCTOR', 'VARIOS')),
  constraint "GastoViaje_monto_no_negativo" check (monto >= 0),
  constraint "GastoViaje_tenantId_fkey"
    foreign key ("tenantId") references public.tenants (id) on delete restrict,
  constraint "GastoViaje_viaje_tenant_fkey"
    foreign key ("viajeId", "tenantId")
    references public."Viaje" (id, "tenantId") on delete restrict
);

create index if not exists "GastoViaje_tenantId_fechaGasto_idx"
  on public."GastoViaje" ("tenantId", "fechaGasto");

create index if not exists "GastoViaje_viajeId_idx"
  on public."GastoViaje" ("viajeId");

alter table public."GastoViaje" enable row level security;

drop policy if exists "GastoViaje_por_tenant" on public."GastoViaje";
create policy "GastoViaje_por_tenant" on public."GastoViaje"
  for all to authenticated
  using ("tenantId" = public.current_tenant_id())
  with check ("tenantId" = public.current_tenant_id());

revoke all on public."GastoViaje" from anon;
grant select, insert, update, delete on public."GastoViaje" to authenticated;

commit;

-- Verificación:
--   select column_name, data_type
--     from information_schema.columns
--    where table_name = 'Viaje'
--      and column_name in ('salidaReal', 'completadoAt');
--
--   select column_name, data_type
--     from information_schema.columns
--    where table_name = 'GastoViaje'
--    order by ordinal_position;
