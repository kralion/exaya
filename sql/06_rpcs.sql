-- 06 — RPC de contadores + índice único de asiento.
--
-- Ejecutar DESPUÉS de tener RLS/grants configurados (contrato en
-- docs/data-api-migration.md §5.1). Re-ejecutable.
--
-- Qué contiene, y por qué solo esto:
--   1. public.sede_contador_ajustar → la única operación que la Data API no puede
--      hacer: incrementar/decrementar un contador (PostgREST no tiene `+=`, y "Sede"
--      no se expone con UPDATE para que nadie fije contadorBoletos a un valor fijo).
--      Acepta solo ±1, que es lo único que la aplicación usa.
--   2. Índice único ("viajeId","asiento") → cierra la carrera de asientos que hoy
--      solo se evita con lecturas previas en el modal.
--
-- Qué NO contiene, a propósito:
--   · No hay RPC para crear boleto / encomienda / viaje. Son INSERT y UPDATE normales
--     desde el cliente, autorizados por TUS policies. Una función SECURITY DEFINER
--     las saltaría, y entonces tu RLS dejaría de proteger esas escrituras.
--   · No hay policies, ni grants de tabla, ni triggers. La seguridad la configuras tú.
--
-- Orden: bloque 1 → bloque 2. Si el bloque 2 falla por duplicados, la función del
-- bloque 1 ya quedó creada y solo hay que limpiar datos y repetir el bloque 2.

-- =====================================================================================
-- Bloque 1 — Contador de sede
-- =====================================================================================

begin;

create or replace function public.sede_contador_ajustar(
  p_sede_id text,
  p_campo   text,
  p_delta   int
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_claims jsonb := coalesce(current_setting('request.jwt.claims', true), '{}')::jsonb;
  v_sub    text  := v_claims ->> 'sub';
  v_role   text  := v_claims ->> 'role';
  v_rows   int;
begin
  -- Solo los dos contadores reales; el nombre se interpola con %I, nunca con %s.
  if p_campo is null
     or p_campo not in ('contadorBoletos', 'contadorFacturas') then
    raise exception 'Campo inválido: %', p_campo using errcode = '22023';
  end if;

  -- La aplicación solo suma o resta uno. Evita que un cliente llame con delta grande.
  if p_delta is null or p_delta not in (-1, 1) then
    raise exception 'Delta inválido: % (solo ±1)', p_delta using errcode = '22023';
  end if;

  -- Sin JWT de usuario solo se permite service_role (server functions). `anon` tampoco
  -- tiene EXECUTE (ver grants al final), así que esto es la segunda barrera.
  if v_sub is null and coalesce(v_role, '') <> 'service_role' then
    raise exception 'No autenticado' using errcode = '42501';
  end if;

  execute format(
    'update "Sede" set %1$I = greatest(%1$I + $1, 0) where "id" = $2',
    p_campo
  ) using p_delta, p_sede_id;

  -- OJO: EXECUTE no actualiza FOUND; hay que leer el conteo por GET DIAGNOSTICS.
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    raise exception 'Sede no encontrada: %', p_sede_id using errcode = 'P0002';
  end if;
end;
$$;

-- anon nunca ejecuta; authenticated (el navegador) y service_role (server) sí.
revoke all on function public.sede_contador_ajustar(text, text, int)
  from public, anon;
grant execute on function public.sede_contador_ajustar(text, text, int)
  to authenticated, service_role;

commit;

-- =====================================================================================
-- Bloque 2 — Un asiento por viaje
-- =====================================================================================
--
-- Si esto falla con "could not create unique index", hay asientos duplicados: limpiar
-- primero y re-ejecutar. Consulta de detección (read-only):
--
--   select "viajeId", asiento, count(*), array_agg(id)
--     from "Boleto" group by 1, 2 having count(*) > 1;

begin;

create unique index if not exists "Boleto_viajeId_asiento_key"
  on "Boleto" ("viajeId", "asiento");

commit;

-- =====================================================================================
-- Verificación
-- =====================================================================================
--
-- 1) La función existe y es security definer:
--   select p.proname, p.prosecdef
--     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
--    where n.nspname = 'public' and p.proname = 'sede_contador_ajustar';
--   -- prosecdef = true
--
-- 2) Privilegios: authenticated ejecuta, anon no:
--   select has_function_privilege('authenticated',
--            'public.sede_contador_ajustar(text,text,int)', 'execute') as auth_ok,
--          has_function_privilege('anon',
--            'public.sede_contador_ajustar(text,text,int)', 'execute') as anon_debe_ser_false;
--
-- 3) El índice quedó creado:
--   select indexname, indexdef from pg_indexes
--    where schemaname = 'public' and tablename = 'Boleto'
--      and indexname = 'Boleto_viajeId_asiento_key';
--
-- 4) Prueba funcional (con una sede real, en una transacción que revierte):
--   begin;
--     select contadorBoletos from "Sede" where id = '<sede-id>';
--     select public.sede_contador_ajustar('<sede-id>', 'contadorBoletos', 1);
--     select contadorBoletos from "Sede" where id = '<sede-id>';  -- +1
--   rollback;
--
-- 5) Después de aplicar: regenerar src/types/public.types.ts. El bloque `Functions`
--    deja de ser `never` y aparece:
--      sede_contador_ajustar: {
--        Args: { p_sede_id: string; p_campo: string; p_delta: number }
--        Returns: undefined
--      }
