# ID-GENERATED

Plan para dejar de generar ids en el cliente (nanoid) y para numerar los comprobantes con un correlativo por sede y serie que asigna la base.

Estado: pendiente de confirmación. Según AGENTS.md §2, no se implementa hasta que se apruebe.

## 1. Resumen

| Punto | Decisión |
|---|---|
| Ids | `bigint generated always as identity` en todas las tablas. Nada de UUID ni de nanoid. |
| Correlativo de comprobantes | Un contador por `("tenantId", "sedeId", serie)`. |
| Series | Cada sede usa la suya: `Sede.serieBoleto` y `Sede.serieFactura`. Dos sedes de la misma empresa pueden repetir serie: no se bloquea, porque el contador es por sede. |
| Boleto y Encomienda | Comparten el contador cuando la serie coincide. |
| Formato del código | `B001-00000012`: serie, guion y 8 dígitos. |
| Borrar un comprobante | Pasa a anularse (`ANULADO` / `anulado`). |
| `codigoRastreo` | Lo genera la base en el trigger del insert, no el cliente. |
| Tipos generados | `supabase gen types`, documentado en AGENTS.md §9. |

El trabajo toca `features/`, `shared/api/`, `schemas/`, `netlify/` y `supabase/functions/`. AGENTS.md §5 exige confirmación para lo que está fuera de la feature: este documento es esa confirmación.

## 2. Datos existentes

Todos los datos actuales son de prueba y se borran antes de aplicar nada (fase 0). Por eso:

- No hay backfill, ni que convivir con filas nanoid, ni que reasignar ids.
- Las columnas nuevas nacen `not null`.
- El tenant heredado `'tenant_legacy'` de `07` y `08` desaparece: el signup crea la empresa y su primera sede.

## 3. Estado actual

**Ids**
- `src/lib/supabase/ids.ts` exporta `newId()` (nanoid). Lo usan `shared/api/boletos/db.ts:113`, `shared/api/viajes/db.ts:172`, `shared/api/bus-conductor/db.ts:53` y `:98`, y `shared/api/encomiendas/db.ts:116`.
- `netlify/functions/api.ts:128` (compra anónima de boleto) llama a `nanoid()` directamente.
- `supabase/functions/admin/index.ts` genera ids con prefijos `tn_` y `sd_` (líneas 172-173) y el de `Usuario` (líneas 223 y 295).
- `src/types/public.types.ts`: en `Insert`, todos los `id` son obligatorios excepto `Ruta.id?`. El generador marca como opcional un campo que tiene DEFAULT o que admite null, así que o `Ruta` ya tiene DEFAULT en `id`, o ese campo admite null. Se verifica en la fase 0. Lo mismo pasa con `Encomienda.codigoRastreo?`, que apunta a un DEFAULT que ya existiría en la base.

**Comprobantes**
- `Encomienda.numero` es un `SERIAL` global, no por sede ni por serie.
- `Boleto` no tiene `serie` ni `numero`. Su `codigo` lo arma el cliente como `${serieBoleto}-000${contadorBoletos}` (`features/pasajes/components/registrar-pasaje-modal.tsx:155-157` y `:214-216`), después de llamar a la RPC `sede_contador_ajustar` con +1 y de releer `Sede`.
- Problemas de este diseño:
  1. Si el insert falla, el contador ya subió y queda un hueco.
  2. Al eliminar un boleto se hace -1 al contador (`registrar-pasaje-modal.tsx:128-132`). Si el boleto eliminado no era el último, el siguiente recibe el número de uno que sigue vivo: código duplicado.
  3. Al eliminar una encomienda también se hace -1 a `contadorBoletos` (`features/encomiendas/components/table.tsx:150-154`). Pero crear una encomienda no incrementa ese contador, así que el contador se desfasa.
  4. La compra pública genera el código al azar, `B005-000` más un número de 1 a 1000 (`features/pasajes/components/comprar-pasaje-modal.tsx:71-95`). Puede colisionar, `B005` no está en `SERIES_BOLETO` y no sale de la sede.
- `codigoRastreo` (6 caracteres hexadecimales) lo genera el cliente con nanoid (`features/encomiendas/components/form.tsx:51-53`). Se reenvía al crear y al editar (líneas 101 y 175), así que abrir el formulario de edición cambia el código.

**Enumeración de ids**

La razón por la que el plan anterior prefería UUID era que los ids no se pudieran recorrer. Con `bigint` se recorren. Qué lo cubre y qué no:

- Rutas con sesión (`/viaje/$viajeId`): RLS filtra por empresa; un id de otra empresa devuelve vacío.
- Rutas públicas (`/boletos/viaje/$viajeId`, `/api/shared/viaje/:id`, `/api/boletos/asientos?viajeId=`): van con `service_role`, que ignora RLS y no filtra por empresa. Ahí un id incremental permite recorrer viajes y ver sus boletos (asiento, código, método de pago) de cualquier empresa. Ver §7.

## 4. Decisiones

### 4.1 Ids: `bigint identity`

| | `bigint generated always as identity` | UUID (`gen_random_uuid()`) |
|---|---|---|
| Enumerable | Sí | No |
| Tipos | `id` y todas las FK pasan a `number` | Se quedan `string` |
| Índice | 8 bytes, ordenado | 16 bytes, aleatorio |
| Datos existentes | Se borran (fase 0) | Se borran (fase 0) |
| Importar entre bases | Colisiona | No colisiona |
| Costo en el servidor | `nextval`, secuencial | Default por fila |

Se elige `bigint`. Detalles:

- **Una columna `id` por tabla, no un id global.** `Boleto.id = 1` y `Viaje.id = 1` coexisten: los ids solo son únicos dentro de su tabla.
- **`generated always`.** El cliente no puede enviar `id`, ni siquiera para importar. Un seed que copie ids necesita `overriding system value`.
- **Todas las FK cambian de tipo** (`viajeId`, `usuarioId`, `sedeId`, `busId`, `rutaId`, `tenantId`, `id` de `GastoViaje`). `Usuario.id_auth` no cambia: sigue siendo el `uuid` de `auth.users`.
- **`current_tenant_id()` pasa a devolver `bigint`.** Las policies y los `default public.current_tenant_id()` de `Sede`, `Usuario` y las 6 tablas de negocio siguen igual, pero cambia el tipo de retorno: no basta `create or replace`, hay que borrar la función y recrear las policies (fase 1).
- **PostgREST devuelve `bigint` como número JSON** (seguro por debajo de 2^53) y `supabase-js` lo entrega como `number`.

Efecto en TypeScript:

| Dónde | Cambio |
|---|---|
| `src/types/public.types.ts` | Regenerado: `id: number`, FK `*Id: number`, `Insert.id?: number` |
| `src/shared/auth/session.ts` | `AppSessionUser.id`, `sedeId` y `tenantId` pasan a `number` |
| `src/auth/auth.types.ts` | `toAppUser` valida `number` en lugar de `string` |
| `src/schemas/index.ts` | `usuarioId`, `viajeId`, `busId`, `rutaId`, `sedeId` pasan a `z.number().int().positive()`; los que llegan de un `Select` o de la ruta, a `z.coerce.number().int().positive()` |
| Estado de UI | El centinela `""` para "no hay selección" pasa a `0` (`encomiendaIdToEdit`, `idToEdit`, `usuarioIdToEdit`, `selectedBoleto.id`) |
| `routes/*/$viajeId.tsx` | `Route.useParams()` da `string`: se parsea antes de pasarlo a la feature |
| `netlify/functions/api.ts` | Parsea el id de la ruta con `Number(...)` y rechaza lo que no sea entero positivo |
| `supabase/functions/admin/index.ts` | El insert no envía `id` y se lee el que asignó la base con `.select("id").single()` |

Patrón de SQL (`sql/11_ids_bigint.sql`), en orden padre → hijo:

```sql
begin;

-- 1. Policies fuera: dependen de current_tenant_id(), que cambia de tipo.
drop policy if exists tenants_leer_propia  on public.tenants;
drop policy if exists tenants_editar_propia on public.tenants;
do $$ declare t text; begin
  foreach t in array array['Sede','Usuario','Viaje','Bus','Conductor','Ruta','Boleto','Encomienda'] loop
    execute format('drop policy if exists %I on %I', t || '_por_tenant', t);
  end loop;
end $$;

-- 2. Defaults y función fuera. El default depende de la función, y la función cambia
--    de tipo de retorno: no basta `create or replace`.
alter table "Sede"    alter column "tenantId" drop default;
alter table "Usuario" alter column "tenantId" drop default;
do $$ declare t text; begin
  foreach t in array array['Viaje','Bus','Conductor','Ruta','Boleto','Encomienda'] loop
    execute format('alter table %I alter column "tenantId" drop default', t);
  end loop;
end $$;
drop function if exists public.current_tenant_id();

-- 3. FKs, PKs y columnas id/FK de cada tabla (el mismo patrón en las 10).
alter table "Sede" drop constraint if exists "Sede_tenantId_fkey";
alter table "Sede" drop constraint if exists "Sede_pkey";
alter table "Sede" drop column if exists id;
alter table "Sede" drop column if exists "tenantId";

-- 4. Se recrean: el id primero, la FK después.
alter table public.tenants add column id bigint generated always as identity primary key;
alter table "Sede" add column id bigint generated always as identity primary key;
alter table "Sede" add column "tenantId" bigint not null
  references public.tenants (id) on delete restrict;

create index "Sede_tenantId_idx" on "Sede" ("tenantId");

-- 5. Función y policies de vuelta, ya con bigint.
create or replace function public.current_tenant_id()
returns bigint language sql stable security definer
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

-- 6. Los defaults vuelven, ya con la función en bigint.
alter table "Sede"    alter column "tenantId" set default public.current_tenant_id();
alter table "Usuario" alter column "tenantId" set default public.current_tenant_id();
do $$ declare t text; begin
  foreach t in array array['Viaje','Bus','Conductor','Ruta','Boleto','Encomienda'] loop
    execute format('alter table %I alter column "tenantId" set default public.current_tenant_id()', t);
  end loop;
end $$;

commit;
```

El archivo repite los pasos 3 y 4 en las 10 tablas y recrea las policies de `07` bloque 4 y de `08` bloque 3 al final. Orden: `tenants` → `Ruta`, `Bus`, `Sede` → `Usuario` → `Viaje`, `Conductor` → `Boleto`, `Encomienda`, `GastoViaje`.

### 4.2 Correlativo de comprobantes: por sede y serie

La semilla del código secuencial es la serie dentro de una sede. El contador se guarda por `("tenantId", "sedeId", serie)`.

Por qué no sirven las alternativas:
- **Una `SEQUENCE` de Postgres.** `nextval` no se revierte con `rollback`: un insert fallido deja un hueco.
- **Contadores en `Sede`.** El cliente los mueve en llamadas separadas del insert y hay que sumar y restar a mano. Es la causa de los huecos de §3.

Con una tabla de contadores y `INSERT … ON CONFLICT DO UPDATE` dentro del trigger:
- El `UPDATE` bloquea la fila de la serie hasta el `commit`: dos inserts concurrentes de la misma sede y serie van en fila, sin duplicados.
- Si el insert de la fila falla, el contador también se revierte. No hay huecos.
- La base asigna siempre el número. Lo que mande el cliente se sobrescribe.

`sql/12_comprobante_secuencia.sql` (propuesta):

```sql
create table if not exists public."ComprobanteSecuencia" (
  "tenantId" bigint  not null references public.tenants (id) on delete restrict,
  "sedeId"   bigint  not null references public."Sede" (id) on delete restrict,
  serie      text    not null,
  ultimo     integer not null default 0,
  primary key ("tenantId", "sedeId", serie)
);

alter table public."ComprobanteSecuencia" enable row level security;
-- Sin policies ni grants para authenticated: solo la escribe el trigger.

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

-- Columnas nuevas en Boleto. Nacen NOT NULL porque las tablas están vacías.
alter table "Boleto"
  add column serie    text    not null,
  add column numero   integer not null,
  add column "sedeId" bigint  not null references public."Sede" (id) on delete restrict;

-- Encomienda: la serie deja de ser enum y el número deja de ser SERIAL.
alter table "Encomienda" alter column serie  type text using serie::text;
alter table "Encomienda" alter column numero drop default;
alter table "Encomienda" add  column "sedeId" bigint not null
  references public."Sede" (id) on delete restrict;
drop sequence if exists "Encomienda_numero_seq";
```

Triggers. La sede y la serie salen de quien vende, nunca del payload:

```sql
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

create trigger boleto_asignar_numero before insert on public."Boleto"
  for each row execute function public.boleto_asignar_numero();
```

```sql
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

create trigger encomienda_asignar_numero before insert on public."Encomienda"
  for each row execute function public.encomienda_asignar_numero();
```

Notas del bloque:
- `Boleto.codigo`, `serie`, `numero` y `sedeId` dejan de enviarse desde el cliente: se quitan del `Insert` y de `BoletoInput`.
- `Encomienda.serie` ya no es un enum de dos valores: la serie la pone la sede (`B001..B004` o `F001..F004`). Por eso `SerieEncomienda` se borra cuando el código ya no la nombre, y el formulario solo maneja `factura`, que es la decisión de negocio. Si la serie se quedara en `B001`/`F001` del cliente, el contador compartido con boletos nunca se activaría.
- `security definer` es necesario porque `authenticated` no tiene acceso a `ComprobanteSecuencia`. La función no recibe argumentos del cliente: solo lee `NEW`. Fija `search_path`, como en `06` y `09`.
- Falla de forma cerrada: si no hay usuario o no hay sede, `into strict` lanza excepción y no se inserta nada.

Índices únicos (final del bloque):

```sql
-- Dos sedes de la misma empresa pueden repetir serie, así que `codigo` deja de ser
-- único por empresa y pasa a serlo por sede.
drop index if exists "Boleto_tenantId_codigo_key";

create unique index "Boleto_sedeId_serie_numero_key"
  on "Boleto" ("sedeId", serie, numero);
create unique index "Encomienda_sedeId_serie_numero_key"
  on "Encomienda" ("sedeId", serie, numero);

-- El rastreo público (service_role) busca sin tenant: el código tiene que ser único global.
drop index if exists "Encomienda_tenantId_codigoRastreo_key";
create unique index "Encomienda_codigoRastreo_key" on "Encomienda" ("codigoRastreo");
```

### 4.3 `codigoRastreo`: en el mismo trigger, sin RPC

Se genera en la base, server side, dentro del trigger de §4.2:

- Un RPC que devuelva el código y después un insert del cliente son dos viajes y dos puntos de fallo: si el insert falla, el código se pierde, y el cliente tiene que decidir cuál usar.
- Un RPC `crear_encomienda(...)` con el insert entero sería `security definer` saltando RLS, justo lo que `06` evita a propósito.
- El trigger es atómico con el insert, no gasta códigos y el cliente no manda nada.

El código es aleatorio y no derivado del `id`: con ids incrementales, un código derivado sería predecible, y este código es la llave del rastreo público. El índice único global más el bucle de reintento evitan la colisión.

En el código, `insertEncomienda` pasa a `.insert(...).select("id,serie,numero,codigoRastreo").single()` y devuelve la fila; el mensaje de éxito puede mostrar el folio y el código. El formulario deja de generar el código y de reenviarlo al editar.

### 4.4 Anulación

- `BoletoEstado` gana `ANULADO`. `Encomienda` gana `anulado boolean not null default false`: esa tabla no tiene enum de estado y su `pagado` ya es un boolean, así que el campo sigue el mismo estilo.
- Borrar pasa a ser `update`: `Boleto` a `estado = 'ANULADO'`, `Encomienda` a `anulado = true`. El número no se libera ni se reutiliza.
- El asiento vuelve a venderse: el índice único de asiento (`06` bloque 2) pasa a parcial:

```sql
alter type public."BoletoEstado" add value if not exists 'ANULADO';  -- sola, fuera de transacción

drop index if exists "Boleto_viajeId_asiento_key";
create unique index "Boleto_viajeId_asiento_activo_key"
  on "Boleto" ("viajeId", asiento) where estado <> 'ANULADO';
```

- El mapa de asientos, el rastreo público y el listado operativo de encomiendas excluyen lo anulado. La pestaña de comprobantes lo muestra con un `Tag` para conservar el histórico.

### 4.5 Tipos generados

`src/types/public.types.ts` se regenera con el CLI de Supabase, no con un script propio:

```
bunx supabase gen types typescript --project-id gghuvotutlefoksyefko --schema public > src/types/public.types.ts
```

AGENTS.md §9 queda actualizado con el comando y con la regla de no editarlo a mano. Se regenera después de cada fase con DDL; sin eso, el typecheck valida contra un esquema viejo y no ve los cambios.

## 5. Fases

**Fase 0. Reset de datos de prueba y verificación (SQL Editor, lo ejecuta el usuario)**
1. Backup opcional (`pg_dump` o el backup del dashboard). Los datos son de prueba.
2. Borrar las cuentas de Supabase Auth. Si no, los emails de prueba siguen ocupados y `admin.auth.admin.createUser` falla con conflicto. Esto borra también cualquier login en uso, así que habrá que registrarse otra vez:
   ```sql
   delete from auth.users;  -- en cascada borra "Usuario" por la FK id_auth
   ```
3. Vaciar las tablas en una sola sentencia (`truncate` falla con las FK entre ellas):
   ```sql
   truncate public."GastoViaje", public."Boleto", public."Encomienda", public."Viaje",
            public."Conductor", public."Bus", public."Ruta", public."Usuario",
            public."Sede", public.tenants
     restart identity;
   ```
4. Comprobar que cada tabla quedó en 0 filas.
5. Ver los DEFAULT actuales, con atención a `Ruta.id` y `Encomienda.codigoRastreo`:
   ```sql
   select table_name, column_name, column_default
     from information_schema.columns
    where table_schema = 'public' and column_name in ('id', 'codigoRastreo');
   ```
   Si `codigoRastreo` ya tiene DEFAULT, se conserva o se reemplaza por el trigger de §4.2 (el trigger gana: corre después del DEFAULT).
6. `select version();` (el plan no usa `uuidv7`, así que la versión no bloquea nada).
7. Confirmar que `07`, `08` y `09` están aplicadas.

→ verify: los conteos dan 0 y las consultas 5 a 7 devuelven lo esperado antes de la fase 1.

**Fase 1. Ids `bigint` (`sql/11_ids_bigint.sql`, propuesta)**
1. Ejecutar el archivo completo (§4.1). Recrea policies y `current_tenant_id()`.
2. Código: quitar `newId()` de las 5 llamadas a insert. Borrar `src/lib/supabase/ids.ts`. Quitar `nanoid` de `netlify/functions/api.ts` y de `supabase/functions/admin/index.ts`; en el admin, los insert de `tenants`, `Sede` y `Usuario` se leen con `.select("id").single()`.
3. Tipos de sesión y de formularios: `number` donde hoy es `string`, centinela `""` → `0`, params de ruta parseados (§4.1).
4. Regenerar `src/types/public.types.ts`.
5. `bun remove nanoid`, después de que también haya salido el `customAlphabet` de la fase 2.

→ verify: un insert sin id deja una fila con `id` numérico (SQL Editor). No queda `nanoid` en `src/`, `netlify/` ni `supabase/functions/`. Las policies siguen aplicando: con una sesión real, `select count(*) from "Viaje"` devuelve solo lo de tu empresa. El typecheck se hace solo cuando se pida (AGENTS.md §3).

**Fase 2. Correlativo de comprobantes (`sql/12_comprobante_secuencia.sql`, propuesta)**
1. Volver a vaciar las tablas si se creó data entre fases.
2. Ejecutar el archivo: tabla de contadores, columnas, función, triggers e índices únicos (§4.2).
3. Boletos: `insertBoleto` deja de enviar `codigo`, hace `.select("codigo").single()` y devuelve el código. `registrar-pasaje-modal.tsx` ya no llama a `incrementBoletoCounter` ni calcula `codigoOperacion` (líneas 148-158 y 207-217); muestra el `codigo` que devuelve la mutación.
4. Compra pública: `crearBoleto` en `netlify/functions/api.ts` resuelve `usuarioId` del viaje (ya no viene del cliente) y no envía `codigo`. Se quitan la generación aleatoria de `comprar-pasaje-modal.tsx:71-95` y el `usuarioId` fijo de la línea 94.
5. Encomiendas: `insertEncomienda` no envía `codigoRastreo` ni `serie`; devuelve la fila. El formulario quita `customAlphabet`, `trackingCode` y `serie` (líneas 32, 51-53, 95, 101, 154, 175, 225).
6. Regenerar los tipos.

→ verify: 20 inserts concurrentes en la misma sede y serie dan 20 números distintos y sin huecos. Un insert que falla no consume número. `select * from "ComprobanteSecuencia"` con una sesión de usuario da error de permisos. Formato del código: `B001-00000012` (8 dígitos) en `parcel-ticket.tsx:38` y `:164`.

**Fase 3. Anulación (`sql/13_anulados.sql`, propuesta)**
1. `alter type ... add value 'ANULADO'` sola, fuera de transacción.
2. `Encomienda.anulado`, índices parciales y de filtro (§4.4).
3. Código: `useDeleteBoleto`/`removeBoleto` → `useAnularBoleto`/`anularBoleto` (`update estado`). `useDeleteEncomienda`/`removeEncomienda` → `useAnularEncomienda`/`anularEncomienda`. El modal de pasajes y la tabla de encomiendas dejan de decrementar contadores.
4. Listados: `fetchEncomiendas` y `elRastreo` filtran `anulado = false`; `elViaje` filtra los boletos `ANULADO` al armar la respuesta pública; el mapa de asientos los trata como libres.
5. Regenerar los tipos.

→ verify: anular un boleto libera el asiento y otro boleto puede ocuparlo. El código del anulado no se repite. Una encomienda anulada no aparece en el rastreo.

**Fase 4. Retirar los contadores viejos**
1. Quitar las columnas `contadorBoletos` y `contadorFacturas` de `Sede`, la RPC `sede_contador_ajustar` (`06` y `09`) y `ajustarContador` con `ContadorSede`/`AjusteContador` en `shared/api/sedes`.
2. Quitar el enum `SerieEncomienda` cuando nadie lo nombre (`EncomiendaSerie` en `shared/api/encomiendas/types.ts`, `encomiendaSchema.serie`).
3. `BoletoInput` sin `codigo`, `serie` ni `numero`; `EncomiendaInput` sin `serie`, `numero`, `codigoRastreo` ni `sedeId`.

→ verify: la búsqueda de `contadorBoletos|ajustarContador|sede_contador_ajustar|SerieEncomienda` en `src/` no devuelve nada. Ninguna eliminación deja huecos ni duplicados.

**Fase 5. Documentación**
- `sql/07_tenants.sql:37` (dice que los ids son nanoid) y su bloque del tenant heredado.
- `FOLLOWS-UP.md:141` y `docs/data-api-migration.md:772` (dicen que ninguna tabla tiene DEFAULT en `id`).
- `sql/README.md` (lista de archivos: `11`, `12`, `13`).
- `AGENTS.md` §9 (ya actualizado con `supabase gen types`).
- Las copias de skills en `.cline/`, `.cursor/` y `.opencode/` apuntan a `src/shared/types/database.types.ts`, que no existe: unificar con `src/types/public.types.ts`.

## 6. Archivos afectados

| Archivo | Cambio |
|---|---|
| `src/types/public.types.ts` | Regenerado: ids y FK `number`, `Insert.id?` |
| `src/lib/supabase/ids.ts` | Se borra |
| `netlify/functions/api.ts` | Sin nanoid; `usuarioId` del viaje; ids parseados; filtra `ANULADO` |
| `supabase/functions/admin/index.ts` | Sin nanoid; insert sin id + `.select("id")` |
| `src/shared/auth/session.ts`, `src/auth/auth.types.ts` | `id`/`sedeId`/`tenantId` numéricos; validación `number` |
| `src/schemas/index.ts` | Ids numéricos; `codigo` y `serie` fuera de los schemas de boleto y encomienda |
| `src/shared/api/boletos/*` | Input sin `codigo`/`serie`/`numero`; insert devuelve `codigo`; anular en vez de borrar |
| `src/shared/api/encomiendas/*` | Input sin `serie`/`numero`/`codigoRastreo`/`sedeId`; insert devuelve la fila; anular |
| `src/shared/api/viajes/*` | Sin `newId`; ids `number`; el insert devuelve `number` |
| `src/shared/api/bus-conductor/*` | Sin `newId`; ids `number` |
| `src/shared/api/sedes/*` | `sedeId` numérico; se retiran los contadores |
| `src/features/pasajes/components/registrar-pasaje-modal.tsx` | Sin contadores; sin `codigoOperacion`; anular |
| `src/features/pasajes/components/comprar-pasaje-modal.tsx` | Sin código aleatorio ni `usuarioId` fijo |
| `src/features/encomiendas/components/form.tsx` | Sin nanoid; centinela `0`; sin `serie`/`codigoRastreo` |
| `src/features/encomiendas/components/table.tsx` | Sin `decreaseBoletoCounter`; anular |
| `src/features/encomiendas/components/parcel-ticket.tsx` | Folio con 8 dígitos |
| `src/features/programacion/**` | Centinela `0`; `viajeId`/`usuarioId` numéricos |
| `src/features/programacion/comprobantes/**` | Anular en vez de borrar; `ANULADO` visible con `Tag` |
| `src/routes/boletos/viaje/$viajeId.tsx`, `src/routes/_app/viaje/$viajeId.tsx` | Parsear el param a número |
| `sql/11_ids_bigint.sql`, `sql/12_comprobante_secuencia.sql`, `sql/13_anulados.sql` | Nuevos |

## 7. Pendiente de confirmar

1. **Rutas públicas con ids incrementales.** `/api/shared/viaje/:id` y `/api/boletos/asientos?viajeId=` van con `service_role` y sin tenant: con ids secuenciales se pueden recorrer. Opciones: (a) agregar `Viaje.codigoPublico` (8 caracteres aleatorios, único) y usarlo solo en los enlaces públicos, dejando el id numérico para todo lo demás; (b) dejarlo así y anotarlo como deuda antes de producción. Recomiendo (a) en una fase aparte, porque cambia el enlace que se comparte y no bloquea este plan.
2. **DEFAULT que ya existen.** La fase 0 paso 5 confirma `Ruta.id` y `Encomienda.codigoRastreo`. Si `Ruta.id` tiene default, se reemplaza igual por identity. Si `codigoRastreo` ya se genera en la base, se conserva y el trigger solo lo completa si viene nulo.
3. **`Encomienda.serie` derivada de la sede.** Pasa de enum a `text` y la elige la sede según `factura`. Es lo que hace real el contador compartido con boletos; si se prefiere seguir eligiendo `B001`/`F001` a mano, el contador compartido no se activa.
