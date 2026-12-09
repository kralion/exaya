-- sql/01_new_tables.sql
-- Nuevo esquema: tablas en minúsculas con id bigint generated always as identity.
-- Multitenancy root: public.empresas (reemplaza a public.tenants, que se borra aparte).
-- FKs con ON DELETE CASCADE.
-- No toca las tablas existentes (Boleto, Usuario, tenants, etc.).

-- ============================================================
-- empresas (raíz del multitenancy, reemplaza a tenants)
-- ============================================================
create table if not exists public.empresas (
  id bigint generated always as identity primary key,
  nombre text not null,
  slug text not null unique,
  estado text not null default 'ACTIVO',
  plan_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- rutas
-- ============================================================
create table if not exists public.rutas (
  id bigint generated always as identity primary key,
  ciudad_origen text not null,
  ciudad_destino text not null,
  terminal_origen text not null,
  terminal_destino text not null,
  duracion_estimada integer not null,
  tenant_id bigint not null references public.empresas (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists rutas_tenant_id_idx on public.rutas (tenant_id);

-- ============================================================
-- buses
-- ============================================================
create table if not exists public.buses (
  id bigint generated always as identity primary key,
  placa text not null,
  modelo text not null,
  asientos integer not null,
  foto text not null,
  tenant_id bigint not null references public.empresas (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists buses_tenant_id_idx on public.buses (tenant_id);

-- ============================================================
-- sedes
-- ============================================================
create table if not exists public.sedes (
  id bigint generated always as identity primary key,
  agencia text not null,
  agencia_ubicacion text not null,
  serie_boleto text not null,
  serie_factura text not null,
  tenant_id bigint not null references public.empresas (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists sedes_tenant_id_idx on public.sedes (tenant_id);

-- ============================================================
-- usuarios
-- ============================================================
create table if not exists public.usuarios (
  id bigint generated always as identity primary key,
  nombres text not null,
  apellidos text not null,
  email text not null,
  usuario_dni text not null,
  telefono text not null,
  foto text,
  id_auth text,
  rol text not null default 'USER',
  is_deleted boolean not null default false,
  sede_id bigint not null references public.sedes (id) on delete cascade,
  tenant_id bigint not null references public.empresas (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists usuarios_tenant_id_idx on public.usuarios (tenant_id);
create index if not exists usuarios_sede_id_idx on public.usuarios (sede_id);
create index if not exists usuarios_id_auth_idx on public.usuarios (id_auth);

-- ============================================================
-- viajes
-- ============================================================
create table if not exists public.viajes (
  id bigint generated always as identity primary key,
  salida timestamptz not null,
  salida_real timestamptz,
  estado text not null default 'DISPONIBLE',
  tarifa_general numeric not null,
  tarifas numeric[],
  completado_at timestamptz,
  bus_id bigint not null references public.buses (id) on delete cascade,
  ruta_id bigint not null references public.rutas (id) on delete cascade,
  usuario_id bigint not null references public.usuarios (id) on delete cascade,
  tenant_id bigint not null references public.empresas (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists viajes_tenant_id_idx on public.viajes (tenant_id);
create index if not exists viajes_usuario_id_idx on public.viajes (usuario_id);
create index if not exists viajes_ruta_id_idx on public.viajes (ruta_id);
create index if not exists viajes_bus_id_idx on public.viajes (bus_id);

-- ============================================================
-- conductores
-- ============================================================
create table if not exists public.conductores (
  id bigint generated always as identity primary key,
  nombres text not null,
  apellidos text not null,
  telefono text not null,
  conductor_dni text not null,
  numero_licencia text not null,
  clase_licencia text not null,
  disponibilidad boolean not null default true,
  foto text,
  viaje_id bigint references public.viajes (id) on delete cascade,
  tenant_id bigint not null references public.empresas (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists conductores_tenant_id_idx on public.conductores (tenant_id);
create index if not exists conductores_viaje_id_idx on public.conductores (viaje_id);

-- ============================================================
-- boletos
-- ============================================================
create table if not exists public.boletos (
  id bigint generated always as identity primary key,
  codigo text not null,
  serie text not null,
  numero integer not null,
  asiento integer not null,
  destino text not null,
  estado text not null default 'DISPONIBLE',
  metodo_pago text not null,
  precio numeric not null,
  pasajero_nombres text not null,
  pasajero_apellidos text not null,
  pasajero_dni text not null,
  fecha_registro timestamptz not null default now(),
  sede_id bigint not null references public.sedes (id) on delete cascade,
  usuario_id bigint not null references public.usuarios (id) on delete cascade,
  viaje_id bigint not null references public.viajes (id) on delete cascade,
  tenant_id bigint not null references public.empresas (id) on delete cascade
);

create index if not exists boletos_tenant_id_idx on public.boletos (tenant_id);
create index if not exists boletos_usuario_id_idx on public.boletos (usuario_id);
create index if not exists boletos_viaje_id_idx on public.boletos (viaje_id);
create index if not exists boletos_sede_id_idx on public.boletos (sede_id);
create unique index if not exists boletos_sede_id_serie_numero_key
  on public.boletos (sede_id, serie, numero);
create unique index if not exists boletos_viaje_id_asiento_activo_key
  on public.boletos (viaje_id, asiento) where estado <> 'ANULADO';

-- ============================================================
-- encomiendas
-- ============================================================
create table if not exists public.encomiendas (
  id bigint generated always as identity primary key,
  codigo_rastreo text not null,
  descripcion text not null,
  destinatario_nombres text not null,
  destinatario_apellidos text not null,
  destinatario_dni text not null,
  remitente_nombres text not null,
  remitente_apellidos text not null,
  remitente_dni text not null,
  ruc text,
  razon_social text,
  destino text not null,
  precio numeric not null,
  factura boolean not null default false,
  pagado boolean not null default false,
  anulado boolean not null default false,
  numero integer not null,
  serie text not null,
  fecha_envio timestamptz not null default now(),
  fecha_recepcion timestamptz,
  sede_id bigint not null references public.sedes (id) on delete cascade,
  usuario_id bigint not null references public.usuarios (id) on delete cascade,
  viaje_id bigint not null references public.viajes (id) on delete cascade,
  tenant_id bigint not null references public.empresas (id) on delete cascade
);

create index if not exists encomiendas_tenant_id_idx on public.encomiendas (tenant_id);
create index if not exists encomiendas_usuario_id_idx on public.encomiendas (usuario_id);
create index if not exists encomiendas_viaje_id_idx on public.encomiendas (viaje_id);
create index if not exists encomiendas_sede_id_idx on public.encomiendas (sede_id);
create unique index if not exists encomiendas_sede_id_serie_numero_key
  on public.encomiendas (sede_id, serie, numero);
create unique index if not exists encomiendas_codigo_rastreo_key
  on public.encomiendas (codigo_rastreo);

-- ============================================================
-- gastos_viaje
-- ============================================================
create table if not exists public.gastos_viaje (
  id bigint generated always as identity primary key,
  categoria text not null,
  descripcion text,
  monto numeric not null,
  fecha_gasto timestamptz not null default now(),
  viaje_id bigint not null references public.viajes (id) on delete cascade,
  tenant_id bigint not null references public.empresas (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists gastos_viaje_tenant_id_idx on public.gastos_viaje (tenant_id);
create index if not exists gastos_viaje_viaje_id_idx on public.gastos_viaje (viaje_id);

-- ============================================================
-- comprobante_secuencia (contador por empresa, sede, serie)
-- ============================================================
create table if not exists public.comprobante_secuencia (
  tenant_id bigint not null references public.empresas (id) on delete restrict,
  sede_id bigint not null references public.sedes (id) on delete restrict,
  serie text not null,
  ultimo integer not null default 0,
  primary key (tenant_id, sede_id, serie)
);

alter table public.comprobante_secuencia enable row level security;

-- ============================================================
-- RLS: tablas de negocio filtran por tenant_id = current_tenant_id()
-- current_tenant_id() debe devolver bigint (se define abajo)
-- ============================================================
do $$
declare t text;
begin
  foreach t in array array[
    'rutas','buses','sedes','usuarios','viajes','conductores','boletos',
    'encomiendas','gastos_viaje'
  ] loop
    execute format($f$
      alter table public.%I enable row level security;
      drop policy if exists %I_por_tenant on public.%I;
      create policy %I_por_tenant on public.%I
        for all to authenticated
        using (tenant_id = public.current_tenant_id())
        with check (tenant_id = public.current_tenant_id());
    $f$, t, t, t, t, t);
  end loop;
end $$;

-- empresas: leer/editar propia
alter table public.empresas enable row level security;
drop policy if exists empresas_leer_propia on public.empresas;
drop policy if exists empresas_editar_propia on public.empresas;
create policy empresas_leer_propia on public.empresas
  for select to authenticated
  using (id = public.current_tenant_id());
create policy empresas_editar_propia on public.empresas
  for all to authenticated
  using (id = public.current_tenant_id())
  with check (id = public.current_tenant_id());

-- ============================================================
-- Función current_tenant_id() en bigint (lee de empresas)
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
    (select u.tenant_id from public.usuarios u
      where u.id_auth = (coalesce(current_setting('request.jwt.claims', true), '{}')::jsonb) ->> 'sub'
      limit 1)
  );
$$;

revoke all on function public.current_tenant_id() from public, anon;
grant execute on function public.current_tenant_id() to authenticated, service_role;

-- ============================================================
-- Función siguiente_numero_comprobante (trigger helper)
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
  insert into public.comprobante_secuencia (tenant_id, sede_id, serie, ultimo)
  values (p_tenant_id, p_sede_id, p_serie, 1)
  on conflict (tenant_id, sede_id, serie)
  do update set ultimo = comprobante_secuencia.ultimo + 1
  returning comprobante_secuencia.ultimo into v_numero;

  return v_numero;
end;
$$;

revoke all on function public.siguiente_numero_comprobante from public, anon;
grant execute on function public.siguiente_numero_comprobante to authenticated, service_role;

-- ============================================================
-- Triggers: asignar número y código al insertar
-- ============================================================
create or replace function public.boletos_asignar_numero()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_sede_id bigint;
  v_serie   text;
begin
  select u.sede_id, s.serie_boleto::text
    into strict v_sede_id, v_serie
    from public.usuarios u
    join public.sedes s on s.id = u.sede_id
   where u.id = new.usuario_id;

  new.sede_id := v_sede_id;
  new.serie   := v_serie;
  new.numero  := public.siguiente_numero_comprobante(new.tenant_id, v_sede_id, v_serie);
  new.codigo  := v_serie || '-' || lpad(new.numero::text, 8, '0');
  return new;
end;
$$;

create trigger boletos_asignar_numero
  before insert on public.boletos
  for each row execute function public.boletos_asignar_numero();

create or replace function public.encomiendas_asignar_numero()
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
  select u.sede_id,
         case when new.factura then s.serie_factura::text
              else s.serie_boleto::text end
    into strict v_sede_id, v_serie
    from public.usuarios u
    join public.sedes s on s.id = u.sede_id
   where u.id = new.usuario_id;

  new.sede_id := v_sede_id;
  new.serie   := v_serie;
  new.numero  := public.siguiente_numero_comprobante(new.tenant_id, v_sede_id, v_serie);

  loop
    v_intento := v_intento + 1;
    v_codigo  := substr(md5(random()::text || clock_timestamp()::text), 1, 6);
    exit when not exists (
      select 1 from public.encomiendas e where e.codigo_rastreo = v_codigo
    );
    if v_intento >= 10 then
      raise exception 'No se pudo generar un código de rastreo' using errcode = 'P0001';
    end if;
  end loop;

  new.codigo_rastreo := v_codigo;
  return new;
end;
$$;

create trigger encomiendas_asignar_numero
  before insert on public.encomiendas
  for each row execute function public.encomiendas_asignar_numero();

-- ============================================================
-- Comentarios
-- ============================================================
comment on table public.empresas is 'Raiz del multitenancy. Reemplaza a public.tenants (se borra aparte).';
comment on table public.boletos is 'Nueva tabla lowercase con id bigint identity. El codigo se asigna por trigger.';
comment on table public.encomiendas is 'Nueva tabla lowercase con id bigint identity. Numero y codigo de rastreo se asignan por trigger.';
