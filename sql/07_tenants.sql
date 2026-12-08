-- 07 — Tenancy: tabla public.tenants + vínculo de Sede/Usuario.
--
-- PROPUESTA. Revisar antes de ejecutar; no está aplicada.
--
-- Ejecutar con la conexión directa (puerto 5432), no con el pooler.
-- Re-ejecutable: todo es `if not exists` / `create or replace`.
--
-- Qué resuelve:
--   Hoy no existe ninguna entidad de empresa (ver ARCHITECTURE-V2.md §1): `Sede` es lo
--   más parecido a un tenant, y `Boleto`/`Encomienda`/`Viaje`/`Bus`/`Conductor`/`Ruta`
--   no cuelgan de nada. Sin una tabla de tenant no hay dónde poner el `tenant_id` que
--   necesita el aislamiento, ni dónde registrar una empresa nueva en el signup.
--
-- Qué contiene:
--   Bloque 1 → public.tenants (id, nombre, slug, estado, plan_id, timestamps).
--   Bloque 2 → "tenantId" en "Sede" y "Usuario", con backfill a un tenant heredado.
--   Bloque 3 → public.current_tenant_id(), el helper que usará cada policy RLS.
--   Bloque 4 → RLS de tenants (lectura del propio, escritura del OWNER).
--   Bloque 5 → comentado: el resto de tablas de negocio y los índices compuestos.
--
-- Qué NO contiene, a propósito:
--   · No crea policies para "Sede", "Usuario" ni el resto: esta migración solo pone la
--     columna. Las policies por tabla van en su propio archivo, cuando cada `db.ts`
--     tenga el filtro por tenant y el signup cree la empresa.
--   · No toca `Usuario.email`: el email es la credencial de Supabase Auth y debe seguir
--     siendo único GLOBAL. Lo que pasa a ser único por tenant es `usuarioDni`.
--
-- Orden obligatorio: bloque 1 → 2 → 3 → 4. El bloque 5 se ejecuta DESPUÉS del código.

-- =====================================================================================
-- Bloque 1 — La tabla
-- =====================================================================================

begin;

create table if not exists public.tenants (
  -- Ids se generan en el cliente con nanoid (`newId()`), como el resto de tablas:
  -- ninguna tabla tiene DEFAULT en `id`.
  id          text        primary key,
  nombre      text        not null,
  -- Identificador legible para URLs/subdominios. Único global: es la identidad pública.
  slug        text        not null,
  estado      text        not null default 'ACTIVO',
  -- Sin tabla de planes todavía; queda libre para cuando exista el billing.
  plan_id     text,
  -- `timestamp(3)` sin zona, como el resto de la base. Las dos con default para que el
  -- insert del signup no tenga que calcular hora de pared.
  created_at  timestamp(3) not null default (now() at time zone 'utc')::timestamp(3),
  updated_at  timestamp(3) not null default (now() at time zone 'utc')::timestamp(3),
  constraint tenants_slug_key unique (slug),
  constraint tenants_slug_formato check (slug ~ '^[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$'),
  constraint tenants_estado_valido check (estado in ('ACTIVO', 'SUSPENDIDO', 'CANCELADO'))
);

-- Búsqueda por slug en cada request (routing por subdominio / login por empresa).
create index if not exists tenants_slug_idx on public.tenants (slug);

commit;

-- Verificación 1:
-- select * from public.tenants;

-- =====================================================================================
-- Bloque 1b — Rol OWNER
--
-- Quien crea una empresa es su dueño, y el enum actual solo tiene ADMIN/USER/GUEST.
-- `add value if not exists` es idempotente y NO va dentro de una transacción: PostgreSQL
-- no permite usar un valor de enum nuevo en la misma transacción que lo creó.
-- =====================================================================================

alter type public."Rol" add value if not exists 'OWNER';

-- Verificación 1b:
-- select unnest(enum_range(null::public."Rol"));  -- debe incluir OWNER

-- =====================================================================================
-- Bloque 2 — Vínculo de Sede y Usuario
--
-- Se agrega como NULL, se rellena con un tenant heredado y solo al final pasa a NOT NULL.
-- Si esta base ya tiene datos de producción, ese tenant heredado es la empresa actual.
-- =====================================================================================

begin;

-- El tenant que se queda con los datos existentes. Ajustar nombre/slug a los reales.
-- `on conflict (slug) do nothing` para que el bloque sea re-ejecutable.
insert into public.tenants (id, nombre, slug, estado, plan_id)
values (
  'tenant_legacy',
  'Exaya',
  'exaya',
  'ACTIVO',
  null
)
on conflict (slug) do nothing;

alter table "Sede"    add column if not exists "tenantId" text;
alter table "Usuario" add column if not exists "tenantId" text;

update "Sede"    set "tenantId" = 'tenant_legacy' where "tenantId" is null;
update "Usuario" set "tenantId" = 'tenant_legacy' where "tenantId" is null;

-- FK a tenants. `on delete restrict`: nunca se borra una empresa con datos vivos.
alter table "Sede"
  drop constraint if exists "Sede_tenantId_fkey";
alter table "Sede"
  add constraint "Sede_tenantId_fkey"
  foreign key ("tenantId") references public.tenants (id) on delete restrict;

alter table "Usuario"
  drop constraint if exists "Usuario_tenantId_fkey";
alter table "Usuario"
  add constraint "Usuario_tenantId_fkey"
  foreign key ("tenantId") references public.tenants (id) on delete restrict;

-- "Una sede pertenece a una empresa": toda consulta por tenant filtra por esta columna.
create index if not exists "Sede_tenantId_idx"    on "Sede"    ("tenantId");
create index if not exists "Usuario_tenantId_idx" on "Usuario" ("tenantId");

-- Recién ahora se cierra: si algo quedó null, esto falla y no deja la base a medias.
alter table "Sede"    alter column "tenantId" set not null;
alter table "Usuario" alter column "tenantId" set not null;

commit;

-- Verificación 2:
-- select count(*) from "Sede"    where "tenantId" is null;  -- 0
-- select count(*) from "Usuario" where "tenantId" is null;  -- 0

-- =====================================================================================
-- Bloque 3 — Helper para RLS
--
-- Cada policy va a necesitar "¿de qué empresa es el que llama?". Se resuelve una vez
-- aquí: primero el claim del JWT (rápido, sin consultar), y si el token no lo trae, la
-- fila de "Usuario" vinculada a auth.uid().
--
-- `not_volatile` implícito: `stable` permite al planner cachear el resultado dentro de
-- una misma sentencia, que es exactamente lo que se quiere en una policy.
-- =====================================================================================

begin;

create or replace function public.current_tenant_id()
returns text
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(
    -- Claim custom: se puede emitir desde un Auth Hook cuando la sesión lo trae.
    nullif(
      (coalesce(current_setting('request.jwt.claims', true), '{}')::jsonb) ->> 'tenant_id',
      ''
    ),
    -- Fallback: la empresa del usuario autenticado.
    (
      select u."tenantId"
        from public."Usuario" u
       where u."id_auth" = (coalesce(current_setting('request.jwt.claims', true), '{}')::jsonb) ->> 'sub'
       limit 1
    )
  );
$$;

-- authenticated la ejecuta (la usan las policies); anon no tiene tenant que resolver.
revoke all on function public.current_tenant_id() from public, anon;
grant execute on function public.current_tenant_id() to authenticated, service_role;

commit;

-- Verificación 3 (con una sesión de usuario, no como postgres):
-- select public.current_tenant_id();

-- =====================================================================================
-- Bloque 4 — RLS de la propia tabla tenants
--
-- Es la única tabla cuyo RLS va en este archivo: sin él, cualquier usuario autenticado
-- podría cambiar el estado o el plan de otra empresa.
-- =====================================================================================

begin;

alter table public.tenants enable row level security;

-- Cada uno ve su empresa. No hay listado global para `authenticated`.
drop policy if exists tenants_leer_propia on public.tenants;
create policy tenants_leer_propia on public.tenants
  for select
  to authenticated
  using (id = public.current_tenant_id());

-- Solo el OWNER edita los datos de su empresa (nombre, slug, plan). El estado lo cambia
-- el backoffice con service_role: un tenant no se reactiva solo.
drop policy if exists tenants_editar_propia on public.tenants;
create policy tenants_editar_propia on public.tenants
  for update
  to authenticated
  using (
    id = public.current_tenant_id()
    and exists (
      select 1
        from public."Usuario" u
       where u."id_auth" = (coalesce(current_setting('request.jwt.claims', true), '{}')::jsonb) ->> 'sub'
         and u.rol = 'OWNER'
         and u."isDeleted" = false
    )
  )
  with check (id = public.current_tenant_id());

-- Sin INSERT ni DELETE para `authenticated`: la creación pasa por el signup (Edge
-- Function con service role), y el borrado es una baja lógica vía `estado`.

revoke all on public.tenants from anon;
grant select, update on public.tenants to authenticated;

commit;

-- =====================================================================================
-- Bloque 5 — El resto de tablas de negocio (NO ejecutar todavía)
--
-- Va después de que el código filtre por tenant en cada `db.ts`. Si se agrega la columna
-- antes, la app sigue escribiendo filas sin `tenantId` y el NOT NULL la rompe.
-- =====================================================================================

-- begin;
--
-- -- Mismo procedimiento que el bloque 2, repetido por tabla.
-- alter table "Viaje"      add column if not exists "tenantId" text;
-- alter table "Bus"        add column if not exists "tenantId" text;
-- alter table "Conductor"  add column if not exists "tenantId" text;
-- alter table "Ruta"       add column if not exists "tenantId" text;
-- alter table "Boleto"     add column if not exists "tenantId" text;
-- alter table "Encomienda" add column if not exists "tenantId" text;
--
-- update "Viaje"      set "tenantId" = 'tenant_legacy' where "tenantId" is null;
-- update "Bus"        set "tenantId" = 'tenant_legacy' where "tenantId" is null;
-- update "Conductor"  set "tenantId" = 'tenant_legacy' where "tenantId" is null;
-- update "Ruta"       set "tenantId" = 'tenant_legacy' where "tenantId" is null;
-- update "Boleto"     set "tenantId" = 'tenant_legacy' where "tenantId" is null;
-- update "Encomienda" set "tenantId" = 'tenant_legacy' where "tenantId" is null;
--
-- -- Los índices únicos que hoy son globales pasan a serlo por empresa.
-- -- `Usuario.email` NO se toca: es la credencial de Supabase Auth.
-- drop index if exists "Bus_placa_key";
-- create unique index if not exists "Bus_tenantId_placa_key" on "Bus" ("tenantId", placa);
--
-- drop index if exists "Boleto_codigo_key";
-- create unique index if not exists "Boleto_tenantId_codigo_key" on "Boleto" ("tenantId", codigo);
--
-- drop index if exists "Usuario_usuarioDni_key";
-- create unique index if not exists "Usuario_tenantId_usuarioDni_key"
--   on "Usuario" ("tenantId", "usuarioDni");
--
-- commit;
--
-- -- Y después, una policy por tabla. Patrón único:
-- --   alter table "Viaje" enable row level security;
-- --   create policy viaje_por_tenant on "Viaje"
-- --     for all to authenticated
-- --     using ("tenantId" = public.current_tenant_id())
-- --     with check ("tenantId" = public.current_tenant_id());
-- --
-- -- Excepción: el sitio público (`/boletos`, `/encomiendas/rastreo`) y la compra anónima
-- -- siguen sin sesión. Esos no los cubre RLS: van por `netlify/functions/api.ts` con
-- -- service_role, que ignora las policies por diseño. Al ser service_role, ese archivo
-- -- tiene que filtrar por tenant explícitamente en el WHERE.
