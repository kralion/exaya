-- 09 — Endurecimiento después de activar RLS.
--
-- PROPUESTA. Revisar antes de ejecutar; no está aplicada.
--
-- Con 08 aplicado, cada tabla filtra por empresa vía policy. Quedan dos huecos que RLS
-- no cubre por sí solo:
--
--   1. `sede_contador_ajustar` es SECURITY DEFINER y actualiza "Sede" por id, sin mirar a
--      qué empresa pertenece la sede. Cualquier usuario autenticado puede mover los
--      contadores de otra empresa. RLS no lo detiene porque la función corre como su
--      dueño (postgres), que ignora policies.
--
--   2. `Encomienda.codigoRastreo` no tenía unicidad, y el rastreo público
--      (`/api/encomiendas/rastreo/:codigo`) busca con service_role, que también ignora
--      RLS. Dos empresas con el mismo código devolverían el envío equivocado.
--
-- Requiere 07 y 08 aplicados.

-- =====================================================================================
-- Bloque 1 — Contador de sede con empresa
--
-- Misma función de 06, con una condición extra: la sede tiene que ser de quien llama.
-- `service_role` sigue pudiendo (no tiene claim de usuario y se usa en servidor).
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
  if p_campo is null
     or p_campo not in ('contadorBoletos', 'contadorFacturas') then
    raise exception 'Campo inválido: %', p_campo using errcode = '22023';
  end if;

  if p_delta is null or p_delta not in (-1, 1) then
    raise exception 'Delta inválido: % (solo ±1)', p_delta using errcode = '22023';
  end if;

  if v_sub is null and coalesce(v_role, '') <> 'service_role' then
    raise exception 'No autenticado' using errcode = '42501';
  end if;

  execute format(
    'update "Sede" set %1$I = greatest(%1$I + $1, 0) ' ||
    ' where "id" = $2 ' ||
    '   and ($3 = ''service_role'' or "tenantId" = public.current_tenant_id())',
    p_campo
  ) using p_delta, p_sede_id, coalesce(v_role, '');

  -- EXECUTE no actualiza FOUND; hay que leer el conteo por GET DIAGNOSTICS.
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    -- Mismo error para "no existe" y "es de otra empresa": no se filtra qué sedes
    -- existen en otras empresas.
    raise exception 'Sede no encontrada: %', p_sede_id using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.sede_contador_ajustar(text, text, int)
  from public, anon;
grant execute on function public.sede_contador_ajustar(text, text, int)
  to authenticated, service_role;

commit;

-- =====================================================================================
-- Bloque 2 — Código de rastreo único por empresa
-- =====================================================================================

begin;

create unique index if not exists "Encomienda_tenantId_codigoRastreo_key"
  on "Encomienda" ("tenantId", "codigoRastreo");

commit;

-- =====================================================================================
-- Verificación
-- =====================================================================================
--
-- 1) La función ya filtra por empresa. Con una sede de otra empresa:
--      select public.sede_contador_ajustar('<sede-ajena>', 'contadorBoletos', 1);
--    debe fallar con 'Sede no encontrada'.
--
-- 2) Duplicados de rastreo dentro de una misma empresa (debe ser 0):
--      select "tenantId", "codigoRastreo", count(*)
--        from "Encomienda" group by 1, 2 having count(*) > 1;
--
-- 3) Los accesos del navegador siguen acotados: con una sesión real,
--      select count(*) from "Sede";
--    debe devolver solo las sedes de tu empresa.
