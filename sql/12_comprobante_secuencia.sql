-- sql/12_comprobante_secuencia.sql
-- Fase 2: contador de comprobantes por (tenantId, sedeId, serie) con triggers.
-- Requisito: fase 1 ya aplicada (ids bigint).
-- Ejecutar como un solo bloque en el SQL Editor de Supabase.

begin;

-- ============================================================
-- 1. Tabla de contadores (sin policies para authenticated;
--    solo la escribe el trigger con security definer)
-- ============================================================
create table if not exists public."ComprobanteSecuencia" (
  "tenantId" bigint  not null references public.tenants (id) on delete restrict,
  "sedeId"   bigint  not null references public."Sede" (id) on delete restrict,
  serie      text    not null,
  ultimo     integer not null default 0,
  primary key ("tenantId", "sedeId", serie)
);

alter table public."ComprobanteSecuencia" enable row level security;

-- ============================================================
-- 2. Función siguiente_numero_comprobante
--    INSERT … ON CONFLICT DO UPDATE bloquea la fila de la serie
--    hasta el commit: inserts concurrentes van en fila, sin duplicados ni huecos.
-- ============================================================
create or replace function public.siguiente_numero_comprobante(
  p_tenant_id bigint,
  p_sede_id   bigint,
  p_serie     text
)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_numero integer;
begin
  insert into public."ComprobanteSecuencia" as s ("tenantId", "sedeId", serie, ultimo)
  values (p_tenant_id, p_sede_id, p_serie, 1)
  on conflict ("tenantId", "sedeId", serie)
  do update set ultimo = s.ultimo + 1
  returning s.ultimo into v_numero;

  return v_numero;
end;
$$;

-- ============================================================
-- 3. Columnas nuevas en Boleto (serie, numero, sedeId)
--    Nacen NOT NULL porque las tablas están vacías.
-- ============================================================
alter table "Boleto"
  add column serie    text    not null,
  add column numero   integer not null,
  add column "sedeId" bigint  not null references public."Sede" (id) on delete restrict;

-- ============================================================
-- 4. Encomienda: serie pasa de enum a text, numero sin default, sedeId nueva
-- ============================================================
alter table "Encomienda" alter column serie type text using serie::text;
alter table "Encomienda" alter column numero drop default;
alter table "Encomienda" add column "sedeId" bigint not null
  references public."Sede" (id) on delete restrict;
drop sequence if exists "Encomienda_numero_seq";

-- ============================================================
-- 5. Trigger boleto_asignar_numero
--    La sede y la serie salen de quien vende (usuario logueado), nunca del payload.
-- ============================================================
create or replace function public.boleto_asignar_numero()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_sede_id bigint;
  v_serie   text;
begin
  select u."sedeId", s."serieBoleto"::text
    into strict v_sede_id, v_serie
    from public."Usuario" u
    join public."Sede" s on s.id = u."sedeId"
   where u.id = new."usuarioId";

  new."sedeId" := v_sede_id;
  new.serie    := v_serie;
  new.numero   := public.siguiente_numero_comprobante(new."tenantId", v_sede_id, v_serie);
  new.codigo   := v_serie || '-' || lpad(new.numero::text, 8, '0');
  return new;
end;
$$;

create trigger boleto_asignar_numero
  before insert on public."Boleto"
  for each row execute function public.boleto_asignar_numero();

-- ============================================================
-- 6. Trigger encomienda_asignar_numero (numero + codigoRastreo)
-- ============================================================
create or replace function public.encomienda_asignar_numero()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_sede_id bigint;
  v_serie   text;
  v_codigo  text;
  v_intento int := 0;
begin
  -- `factura` elige la serie de facturas; el resto usa la de boletas de la sede.
  select u."sedeId",
         case when new.factura then s."serieFactura"::text
              else s."serieBoleto"::text end
    into strict v_sede_id, v_serie
    from public."Usuario" u
    join public."Sede" s on s.id = u."sedeId"
   where u.id = new."usuarioId";

  new."sedeId" := v_sede_id;
  new.serie    := v_serie;
  new.numero   := public.siguiente_numero_comprobante(new."tenantId", v_sede_id, v_serie);

  loop
    v_intento := v_intento + 1;
    v_codigo  := substr(md5(random()::text || clock_timestamp()::text), 1, 6);
    exit when not exists (
      select 1 from public."Encomienda" e where e."codigoRastreo" = v_codigo
    );
    if v_intento >= 10 then
      raise exception 'No se pudo generar un código de rastreo' using errcode = 'P0001';
    end if;
  end loop;

  new."codigoRastreo" := v_codigo;
  return new;
end;
$$;

create trigger encomienda_asignar_numero
  before insert on public."Encomienda"
  for each row execute function public.encomienda_asignar_numero();

-- ============================================================
-- 7. Índices únicos
--    Dos sedes de la misma empresa pueden repetir serie: código único por sede.
--    El rastreo público (service_role) busca sin tenant: códigoRastreo único global.
-- ============================================================
drop index if exists "Boleto_tenantId_codigo_key";

create unique index "Boleto_sedeId_serie_numero_key"
  on "Boleto" ("sedeId", serie, numero);

create unique index "Encomienda_sedeId_serie_numero_key"
  on "Encomienda" ("sedeId", serie, numero);

drop index if exists "Encomienda_tenantId_codigoRastreo_key";
create unique index "Encomienda_codigoRastreo_key" on "Encomienda" ("codigoRastreo");

commit;
