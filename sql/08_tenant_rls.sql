-- 08 — Aislamiento por tenant: columnas, índices y RLS.
--
-- PROPUESTA. Revisar antes de ejecutar; no está aplicada.
--
-- Requiere 07_tenants.sql aplicado (tabla `tenants`, `tenantId` en Sede/Usuario y
-- current_tenant_id()).
--
-- Enfoque: el filtro por empresa se hace en la BASE, no en el cliente.
--   1. `tenantId` en las 6 tablas de negocio, con `default public.current_tenant_id()`,
--      así los INSERT del navegador no tienen que enviar el campo.
--   2. Una policy por tabla para `authenticated`: solo ve y escribe lo de su empresa.
--   3. Únicos que hoy son globales (placa, código de boleto, DNI) pasan a serlo por
--      empresa.
--
-- Efecto: `src/shared/api/*/db.ts` no cambia. PostgREST aplica las policies en cada
-- SELECT/INSERT/UPDATE/DELETE, y es imposible olvidar un `.eq("tenantId", ...)`.
--
-- Lo que NO cubre: `service_role` (Netlify Functions y Edge Functions) ignora RLS por
-- diseño. Esos archivos tienen que filtrar por tenant a mano.
--
-- Orden: bloque 1 → 2 → 3 → 4 → 5. Todo es idempotente salvo los DROP de índices.

-- =====================================================================================
-- Bloque 1 — tenantId en las tablas de negocio
--
-- Mismo procedimiento que 07 bloque 2: NULL → backfill → NOT NULL. Sentarlo como NOT NULL
-- antes de rellenar rompe la app en producción.
-- =====================================================================================

begin;

alter table "Viaje"      add column if not exists "tenantId" text;
alter table "Bus"        add column if not exists "tenantId" text;
alter table "Conductor"  add column if not exists "tenantId" text;
alter table "Ruta"       add column if not exists "tenantId" text;
alter table "Boleto"     add column if not exists "tenantId" text;
alter table "Encomienda" add column if not exists "tenantId" text;

update "Viaje"      set "tenantId" = 'tenant_legacy' where "tenantId" is null;
update "Bus"        set "tenantId" = 'tenant_legacy' where "tenantId" is null;
update "Conductor"  set "tenantId" = 'tenant_legacy' where "tenantId" is null;
update "Ruta"       set "tenantId" = 'tenant_legacy' where "tenantId" is null;
update "Boleto"     set "tenantId" = 'tenant_legacy' where "tenantId" is null;
update "Encomienda" set "tenantId" = 'tenant_legacy' where "tenantId" is null;

-- Los hijos heredan la empresa del padre donde la relación es inequívoca.
update "Boleto" b
   set "tenantId" = v."tenantId"
  from "Viaje" v
 where v.id = b."viajeId"
   and b."tenantId" = 'tenant_legacy';

update "Encomienda" e
   set "tenantId" = v."tenantId"
  from "Viaje" v
 where v.id = e."viajeId"
   and e."tenantId" = 'tenant_legacy';

commit;

begin;

-- FK + índice + default en las seis.
do $$
declare
  t text;
begin
  foreach t in array array['Viaje', 'Bus', 'Conductor', 'Ruta', 'Boleto', 'Encomienda']
  loop
    execute format('alter table %I drop constraint if exists %I', t, t || '_tenantId_fkey');
    execute format(
      'alter table %I add constraint %I foreign key ("tenantId") references public.tenants (id) on delete restrict',
      t, t || '_tenantId_fkey'
    );
    execute format('create index if not exists %I on %I ("tenantId")', t || '_tenantId_idx', t);
    -- El default es lo que permite que el navegador inserte sin mandar `tenantId`: se
    -- evalúa por fila y lee el claim del JWT del que inserta.
    execute format(
      'alter table %I alter column "tenantId" set default public.current_tenant_id()',
      t
    );
    execute format('alter table %I alter column "tenantId" set not null', t);
  end loop;
end $$;

-- Mismo default en las dos tablas de 07 (sus filas las crea el signup, que sí lo manda).
alter table "Sede"    alter column "tenantId" set default public.current_tenant_id();
alter table "Usuario" alter column "tenantId" set default public.current_tenant_id();

commit;

-- Verificación 1:
-- select count(*) from "Viaje" where "tenantId" is null;  -- 0 (repetir por tabla)

-- =====================================================================================
-- Bloque 2 — Únicos por empresa
--
-- `Usuario.email` NO se toca: es la credencial de Supabase Auth, única global.
-- =====================================================================================

begin;

alter table "Bus"      drop constraint if exists "Bus_placa_key";
alter table "Boleto"   drop constraint if exists "Boleto_codigo_key";
alter table "Usuario"  drop constraint if exists "Usuario_usuarioDni_key";

drop index if exists "Bus_placa_key";
drop index if exists "Boleto_codigo_key";
drop index if exists "Usuario_usuarioDni_key";

create unique index if not exists "Bus_tenantId_placa_key"
  on "Bus" ("tenantId", placa);

create unique index if not exists "Boleto_tenantId_codigo_key"
  on "Boleto" ("tenantId", codigo);

create unique index if not exists "Usuario_tenantId_usuarioDni_key"
  on "Usuario" ("tenantId", "usuarioDni");

commit;

-- =====================================================================================
-- Bloque 3 — RLS: una policy por tabla
--
-- `for all` con `using` + `with check`: el USING filtra lo que se ve y lo que se puede
-- tocar; el WITH CHECK impide escribir una fila de otra empresa.
-- =====================================================================================

begin;

do $$
declare
  t text;
begin
  foreach t in array array[
    'Sede', 'Usuario', 'Viaje', 'Bus', 'Conductor', 'Ruta', 'Boleto', 'Encomienda'
  ]
  loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists %I on %I', t || '_por_tenant', t);

    -- Regla única. El detalle de quién puede borrar qué (ADMIN, dueño de la fila, etc.)
    -- se queda en la app por ahora: RLS garantiza el aislamiento entre empresas, no los
    -- permisos dentro de una.
    execute format(
      'create policy %I on %I for all to authenticated ' ||
      'using ("tenantId" = public.current_tenant_id()) ' ||
      'with check ("tenantId" = public.current_tenant_id())',
      t || '_por_tenant', t
    );

    -- `anon` no tiene nada que hacer mirando tablas: los flujos públicos van por
    -- Netlify Functions con service_role.
    execute format('revoke all on %I from anon', t);
    execute format('grant select, insert, update, delete on %I to authenticated', t);
  end loop;
end $$;

commit;

-- =====================================================================================
-- Bloque 4 — La sesión lleva el tenant
--
-- La UI necesita `tenantId` para lo que no pasa por PostgREST (mostrar la empresa,
-- invalidar cachés al cambiar de tenant). Se recrea la función con el campo nuevo.
-- =====================================================================================

begin;

create or replace function public.initialize_session()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
           'id',        u."id",
           'email',     u."email",
           'nombres',   u."nombres",
           'apellidos', u."apellidos",
           'foto',      u."foto",
           'rol',       u."rol",
           'sedeId',    u."sedeId",
           'tenantId',  u."tenantId"
         )
    from "Usuario" u
   where u."id_auth" = auth.uid()
     and u."isDeleted" = false;
$$;

revoke all on function public.initialize_session() from public, anon;
grant execute on function public.initialize_session() to authenticated;

commit;

-- =====================================================================================
-- Bloque 5 — Verificación (leer, no modificar)
-- =====================================================================================

-- Con una sesión real (no como postgres), en el SQL Editor de Supabase:
--
--   select public.current_tenant_id();            -- el id de tu empresa
--   select count(*) from "Viaje";                 -- solo los de tu empresa
--   select count(*) from "Usuario";               -- solo los de tu empresa
--
-- Y el mismo SELECT con la anon key debe devolver 0 filas (RLS sin claim de usuario),
-- nunca un error: PostgREST traduce el bloqueo a conjunto vacío.
--
-- Regenerar src/types/public.types.ts después de esto: cambia el retorno de
-- initialize_session() y las columnas de las 6 tablas.
