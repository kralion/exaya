-- sql/11_ids_bigint.sql
-- Fase 1: cambia todas las PK/FK de uuid/nanoid a bigint generated always as identity.
-- Requisito: fase 0 ya aplicada (tablas vacías, auth.users borrado).
-- Ejecutar como un solo bloque en el SQL Editor de Supabase.

begin;

-- ============================================================
-- 0. Policies fuera (dependen de current_tenant_id(), que cambia de tipo)
-- ============================================================
drop policy if exists tenants_leer_propia on public.tenants;
drop policy if exists tenants_editar_propia on public.tenants;

do $$
declare t text;
begin
  foreach t in array array[
    'Sede','Usuario','Viaje','Bus','Conductor','Ruta','Boleto','Encomienda','GastoViaje'
  ] loop
    execute format('drop policy if exists %I on %I', t || '_por_tenant', t);
  end loop;
end $$;

-- ============================================================
-- 1. Defaults fuera y función current_tenant_id fuera
--    (el default depende de la función; no basta create or replace)
-- ============================================================
alter table "Sede"    alter column "tenantId" drop default;
alter table "Usuario" alter column "tenantId" drop default;

do $$
declare t text;
begin
  foreach t in array array['Viaje','Bus','Conductor','Ruta','Boleto','Encomienda','GastoViaje'] loop
    execute format('alter table %I alter column "tenantId" drop default', t);
  end loop;
end $$;

drop function if exists public.current_tenant_id();

-- ============================================================
-- 2. FKs fuera (hijos primero, para poder soltar las PK de los padres)
-- ============================================================
alter table "GastoViaje" drop constraint if exists "GastoViaje_viaje_tenant_fkey";
alter table "GastoViaje" drop constraint if exists "GastoViaje_tenantId_fkey";
alter table "Encomienda" drop constraint if exists "Encomienda_viajeId_fkey";
alter table "Encomienda" drop constraint if exists "Encomienda_usuarioId_fkey";
alter table "Encomienda" drop constraint if exists "Encomienda_tenantId_fkey";
alter table "Boleto" drop constraint if exists "Boleto_viajeId_fkey";
alter table "Boleto" drop constraint if exists "Boleto_usuarioId_fkey";
alter table "Boleto" drop constraint if exists "Boleto_tenantId_fkey";
alter table "Conductor" drop constraint if exists "Conductor_viajeId_fkey";
alter table "Conductor" drop constraint if exists "Conductor_tenantId_fkey";
alter table "Viaje" drop constraint if exists "Viaje_usuarioId_fkey";
alter table "Viaje" drop constraint if exists "Viaje_rutaId_fkey";
alter table "Viaje" drop constraint if exists "Viaje_busId_fkey";
alter table "Viaje" drop constraint if exists "Viaje_tenantId_fkey";
alter table "Usuario" drop constraint if exists "Usuario_sedeId_fkey";
alter table "Usuario" drop constraint if exists "Usuario_tenantId_fkey";
alter table "Sede" drop constraint if exists "Sede_tenantId_fkey";
alter table "Ruta" drop constraint if exists "Ruta_tenantId_fkey";
alter table "Bus" drop constraint if exists "Bus_tenantId_fkey";
alter table public.tenants drop constraint if exists tenants_pkey;

-- ============================================================
-- 3. PKs fuera y columnas id / FK fuera (hijos primero)
-- ============================================================
do $$
declare t text;
begin
  foreach t in array array[
    'GastoViaje','Encomienda','Boleto','Conductor','Viaje','Usuario','Sede','Ruta','Bus'
  ] loop
    execute format('alter table %I drop constraint if exists %I_pkey', t, t);
    execute format('alter table %I drop column if exists id', t);
  end loop;
end $$;

alter table public.tenants drop column if exists id;

-- tenantId y otras FK de cada tabla
alter table "GastoViaje" drop column if exists "tenantId";
alter table "GastoViaje" drop column if exists viajeId;
alter table "Encomienda" drop column if exists "tenantId";
alter table "Encomienda" drop column if exists "usuarioId";
alter table "Encomienda" drop column if exists "viajeId";
alter table "Boleto" drop column if exists "tenantId";
alter table "Boleto" drop column if exists "usuarioId";
alter table "Boleto" drop column if exists "viajeId";
alter table "Conductor" drop column if exists "tenantId";
alter table "Conductor" drop column if exists "viajeId";
alter table "Viaje" drop column if exists "tenantId";
alter table "Viaje" drop column if exists "usuarioId";
alter table "Viaje" drop column if exists "rutaId";
alter table "Viaje" drop column if exists "busId";
alter table "Usuario" drop column if exists "tenantId";
alter table "Usuario" drop column if exists sedeId;
alter table "Sede" drop column if exists "tenantId";
alter table "Ruta" drop column if exists "tenantId";
alter table "Bus" drop column if exists "tenantId";

-- ============================================================
-- 4. id columnas nuevas: bigint generated always as identity PK
--    Orden: padres antes que hijos
-- ============================================================
alter table public.tenants add column id bigint generated always as identity primary key;

alter table "Ruta" add column id bigint generated always as identity primary key;
alter table "Bus" add column id bigint generated always as identity primary key;
alter table "Sede" add column id bigint generated always as identity primary key;

alter table "Usuario" add column id bigint generated always as identity primary key;

alter table "Viaje" add column id bigint generated always as identity primary key;
alter table "Conductor" add column id bigint generated always as identity primary key;

alter table "Boleto" add column id bigint generated always as identity primary key;
alter table "Encomienda" add column id bigint generated always as identity primary key;
alter table "GastoViaje" add column id bigint generated always as identity primary key;

-- ============================================================
-- 5. Columnas FK nuevas (con referencias) e índices
-- ============================================================
alter table "Sede" add column "tenantId" bigint not null
  references public.tenants (id) on delete restrict;
create index "Sede_tenantId_idx" on "Sede" ("tenantId");

alter table "Ruta" add column "tenantId" bigint not null
  references public.tenants (id) on delete restrict;
create index "Ruta_tenantId_idx" on "Ruta" ("tenantId");

alter table "Bus" add column "tenantId" bigint not null
  references public.tenants (id) on delete restrict;
create index "Bus_tenantId_idx" on "Bus" ("tenantId");

alter table "Usuario" add column "tenantId" bigint not null
  references public.tenants (id) on delete restrict;
alter table "Usuario" add column sedeId bigint not null
  references public."Sede" (id) on delete restrict;
create index "Usuario_tenantId_idx" on "Usuario" ("tenantId");
create index "Usuario_sedeId_idx" on "Usuario" (sedeId);

alter table "Viaje" add column "tenantId" bigint not null
  references public.tenants (id) on delete restrict;
alter table "Viaje" add column usuarioId bigint not null
  references public."Usuario" (id) on delete restrict;
alter table "Viaje" add column rutaId bigint not null
  references public."Ruta" (id) on delete restrict;
alter table "Viaje" add column busId bigint not null
  references public."Bus" (id) on delete restrict;
create index "Viaje_tenantId_idx" on "Viaje" ("tenantId");
create index "Viaje_usuarioId_idx" on "Viaje" (usuarioId);
create index "Viaje_rutaId_idx" on "Viaje" (rutaId);
create index "Viaje_busId_idx" on "Viaje" (busId);

alter table "Conductor" add column "tenantId" bigint not null
  references public.tenants (id) on delete restrict;
alter table "Conductor" add column viajeId bigint
  references public."Viaje" (id) on delete restrict;
create index "Conductor_tenantId_idx" on "Conductor" ("tenantId");
create index "Conductor_viajeId_idx" on "Conductor" (viajeId);

alter table "Boleto" add column "tenantId" bigint not null
  references public.tenants (id) on delete restrict;
alter table "Boleto" add column usuarioId bigint not null
  references public."Usuario" (id) on delete restrict;
alter table "Boleto" add column viajeId bigint not null
  references public."Viaje" (id) on delete restrict;
create index "Boleto_tenantId_idx" on "Boleto" ("tenantId");
create index "Boleto_usuarioId_idx" on "Boleto" (usuarioId);
create index "Boleto_viajeId_idx" on "Boleto" (viajeId);

alter table "Encomienda" add column "tenantId" bigint not null
  references public.tenants (id) on delete restrict;
alter table "Encomienda" add column usuarioId bigint not null
  references public."Usuario" (id) on delete restrict;
alter table "Encomienda" add column viajeId bigint not null
  references public."Viaje" (id) on delete restrict;
create index "Encomienda_tenantId_idx" on "Encomienda" ("tenantId");
create index "Encomienda_usuarioId_idx" on "Encomienda" (usuarioId);
create index "Encomienda_viajeId_idx" on "Encomienda" (viajeId);

alter table "GastoViaje" add column "tenantId" bigint not null
  references public.tenants (id) on delete restrict;
alter table "GastoViaje" add column viajeId bigint not null
  references public."Viaje" (id) on delete restrict;
alter table "GastoViaje" add constraint "GastoViaje_viaje_tenant_fkey"
  foreign key (viajeId, "tenantId") references public."Viaje" (id, "tenantId");
create index "GastoViaje_tenantId_idx" on "GastoViaje" ("tenantId");
create index "GastoViaje_viajeId_idx" on "GastoViaje" (viajeId);

-- ============================================================
-- 6. Función current_tenant_id() en bigint
-- ============================================================
create or replace function public.current_tenant_id()
returns bigint
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(
    nullif((coalesce(current_setting('request.jwt.claims', true), '{}')::jsonb) ->> 'tenant_id', '')::bigint,
    (select u."tenantId" from public."Usuario" u
      where u."id_auth" = (coalesce(current_setting('request.jwt.claims', true), '{}')::jsonb) ->> 'sub'
      limit 1)
  );
$$;

revoke all on function public.current_tenant_id() from public, anon;
grant execute on function public.current_tenant_id() to authenticated, service_role;

-- ============================================================
-- 7. Defaults de vuelta (ya con la función en bigint)
-- ============================================================
alter table "Sede"    alter column "tenantId" set default public.current_tenant_id();
alter table "Usuario" alter column "tenantId" set default public.current_tenant_id();

do $$
declare t text;
begin
  foreach t in array array['Viaje','Bus','Conductor','Ruta','Boleto','Encomienda','GastoViaje'] loop
    execute format('alter table %I alter column "tenantId" set default public.current_tenant_id()', t);
  end loop;
end $$;

-- ============================================================
-- 8. Policies de vuelta (mismo nombre que 07 y 08)
-- ============================================================
create policy tenants_leer_propia on public.tenants
  for select to authenticated
  using (id = current_tenant_id());

create policy tenants_editar_propia on public.tenants
  for all to authenticated
  using (id = current_tenant_id())
  with check (id = current_tenant_id());

do $$
declare t text;
begin
  foreach t in array array['Sede','Usuario','Viaje','Bus','Conductor','Ruta','Boleto','Encomienda','GastoViaje'] loop
    execute format($f$
      create policy %I on %I
        for all to authenticated
        using ("tenantId" = public.current_tenant_id())
        with check ("tenantId" = public.current_tenant_id())
    $f$, t || '_por_tenant', t);
  end loop;
end $$;

commit;
