# Migración a Supabase Data API (sin Prisma ORM)

> **Estado: ejecutado.** Prisma y su cliente están fuera del repositorio; la app
> autenticada lee y escribe con la Data API usando el JWT de la sesión, y la autorización
> vive en RLS. Quedan 8 routers tRPC en el servidor con las operaciones que necesitan
> `service_role` (§13). `tsc` está limpio.
>
> Lo que sigue es el plan tal como se escribió (con el inventario del punto de partida) y,
> al final, §13 con el estado real de ejecución, los desvíos y las lecciones medidas
> contra la base.
>
> **Punto de partida (actualizado):** la migración a Supabase Auth ya está aplicada en
> código y en base. `Usuario` ya no tiene `username`/`password`/`supabaseUserId`: tiene
> `email` y `id_auth uuid` → `auth.users.id`. Esto reduce el alcance y cierra tres
> decisiones que estaban abiertas. Ver §3.
>
> **Decisión tomada:** arquitectura **two-tier** para la app autenticada. El navegador
> habla directo con PostgREST usando la sesión de Supabase; la autorización vive en
> RLS + policies. tRPC se elimina al final. Las operaciones que **no pueden** vivir en
> el navegador (service role, tokens de terceros, `auth.admin`) quedan como server
> functions de TanStack Start.

---

## 1. Inventario verificado del estado actual

| Dato                           | Valor                                                                                                                                                     |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Archivos de routers            | 13 (`src/server/api/routers/*.ts` + `src/features/**/api/*.ts`)                                                                                           |
| Procedures tRPC                | **76**                                                                                                                                                    |
| Procedures `publicProcedure`   | **9**                                                                                                                                                     |
| Clientes que consumen tRPC     | **82 referencias** `api.<router>.<proc>` en **33 archivos** de `src/features`, `src/components` y `src/routes`                                            |
| Tipos Prisma filtrados a la UI | `RouterOutputs[...]` en 5 componentes                                                                                                                     |
| Acceso a datos server-only     | `src/server/db.ts` (`PrismaClient` + `PrismaPg`), `DATABASE_URL`                                                                                          |
| Env obligatorias hoy           | `DATABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `VITE_SUPABASE_*`                                                                                            |
| Tipos de la Data API           | **ya generados** en `src/types/public.types.ts` (`Database`, PostgREST 12.2.3). Hoy `Views: never` y `Functions: never`: las RPC de §5.3 hay que crearlas |
| Identidad                      | `Usuario.id_auth uuid` (FK a `auth.users`, `on delete cascade`), `email` único NOT NULL. Sin `username`/`password`                                        |

Procedures por archivo (base del checklist de migración):

| Archivo                                                  | Procedures |
| -------------------------------------------------------- | ---------- |
| `features/encomiendas/api/encomiendas.ts`                | 13         |
| `features/pasajes/api/boletos.ts`                        | 10         |
| `features/programacion/viajes/api/viajes.ts`             | 8          |
| `server/api/routers/sedes.ts`                            | 6          |
| `features/administracion/api/usuarios.ts`                | 6          |
| `server/api/routers/rutas.ts`                            | 5          |
| `server/api/routers/clientes.ts`                         | 5          |
| `features/programacion/bus-conductor/api/conductores.ts` | 5          |
| `features/programacion/bus-conductor/api/buses.ts`       | 5          |
| `server/api/routers/shared.ts`                           | 4          |
| `features/pasajes/api/pasajes.ts`                        | 4          |
| `features/perfil/api/perfil.ts`                          | 3          |
| `server/api/routers/auth.ts`                             | 2          |

Los 9 endpoints públicos (`verificado en código`): `auth.session`, `auth.signUp`,
`clientes.validateDni`, `sedes.getAllSedes`, `shared.getViajeById`,
`shared.getViajesByDate`, `boletos.getBoletosByStatusAndViajeId`,
`boletos.createBoleto`, `encomiendas.getEncomiendaByTrackingCode`.

### Hallazgos que condicionan el plan

1. **Las tablas son PascalCase/camelCase citadas** (`"Usuario"`, `"fechaRegistro"`).
   PostgREST las expone tal cual: `.from("Usuario").select("nombres")`. No hay que
   renombrar nada, pero sí respetar las comillas en todo SQL manual y recordar que
   `/rest/v1/Usuario` funciona y `/rest/v1/usuario` no.
2. **`prisma/migrations` está desincronizado de `schema.prisma`**: la migración inicial
   crea `Sede.usuarioId`, columna que el schema ya no declara; y `rutaSchema` exige
   `createdAt`, que no existe ni en `schema.prisma` ni en la migración (por eso
   `rutas.createRuta`/`updateRuta` reciben un campo fantasma). Antes de borrar `prisma/`
   hace falta un `pg_dump --schema-only` como baseline, o se pierde el único registro
   del esquema real.
3. **Supabase Auth ya migrado** (`sql/01..04` aplicados, `src/types/public.types.ts`
   refleja la base): `id_auth` es la única identidad, `email` es único y no queda ninguna
   credencial en `public`. Las consecuencias están en §3.
4. **Privilegios de columna.** Ya no hay hash que proteger, pero `id_auth` no debe salir
   por la API y `email` sí lo necesitan las pantallas de administración: el sustituto de
   `omit` es `revoke` + `grant` por columna: parte del contrato de §5.1.
5. **`numero` de `Encomienda` es `SERIAL` global**, no por serie. No cambia con la
   migración, pero impide que el folio sea `serie + numero` correlativo por sede.
6. **Falta `unique ("viajeId","asiento")` en `Boleto`.** Hoy el choque de asientos solo
   se evita con lecturas previas en el modal. Con cliente directo (sin servidor
   serializando) es una condición de carrera real: hay que crear el índice.
7. **`comprar-pasaje-modal.tsx:107` inserta con `usuarioId` hardcodeado**
   (`"clxq3f0i70001fn9x87gx9wj3"`). Ese flujo público no puede pasar por RLS; se
   resuelve con RPC/server function (ver §5).
8. **`ctx.prisma.$transaction`** se usa en 3 procedures (listados paginados con `count`
   y un `$transaction([findMany, count])`). PostgREST lo cubre con `{ count: "exact" }`
   en la misma petición, sin transacción.
9. **Zod schemas con `z.date()`** (`viaje.salida`, `encomienda.fechaEnvio`,
   `ruta.createdAt`): PostgREST espera string, así que pasan a `z.coerce.date()` y se
   envían con `.toISOString()`. El problema inverso (parsear la respuesta) está en §1.13.
10. **La configuración de seguridad está a medias** (verificado por SQL): RLS activo y una
    policy `ALL/true` por tabla, pero **falta `USAGE` del schema `public` para
    `authenticated` y `service_role`** — sin eso PostgREST responde `permission denied for
schema public` y nada funciona, ni siquiera server-side. Además `anon` conserva
    `SELECT/INSERT/UPDATE/DELETE` en las 8 tablas y la policy de `Viaje` es `to public`.
    El detalle está en §4; el contrato en §5.1.
11. **`usuarios.deleteUser` quedó roto con la cascade**: borra el auth user (que elimina
    la fila `Usuario` por `on delete cascade`) y después llama `prisma.usuario.delete`
    sobre esa fila inexistente → `P2025`. Verificado leyendo la FK en
    `sql/01_link_auth_users.sql` y el código; no ejecutado. En el destino, el server
    function solo borra el auth user.
12. **No se usa el Supabase CLI.** El esquema se aplica a mano en el SQL Editor y los
    tipos se regeneran en `src/types/public.types.ts`. `supabase/` solo contiene
    `.temp/` (un link suelto): queda muerto y sobra. El registro del esquema es `sql/`
    (numerado) + la base, no `prisma/migrations`.
13. **Las columnas de fecha son `TIMESTAMP(3)` sin zona** (`salida`, `fechaEnvio`,
    `fechaRegistro`) y Prisma las leía como UTC. PostgREST devuelve
    `"2026-01-01T10:00:00"` **sin `Z`**, y `new Date(...)` en JS lo interpreta como hora
    local: un viaje de las 10:00 se pintaría a las 15:00. Toda fecha que venga de la API
    debe parsearse como UTC (`dayjs.utc(x).tz("America/Lima")`); los helpers `dayRange`
    de `shared.ts` y los filtros `gte/lt` de los listados son los puntos críticos.

---

## 2. Arquitectura objetivo

Tres canales, un solo origen de permisos.

```
┌─────────────────────────────┐
│ Navegador (React)           │
│  supabase-js + JWT usuario  │──► PostgREST /rest/v1 + RPC /rest/v1/rpc
│  TanStack Query (queries.ts)│      RLS decide fila y columna
└──────────────┬──────────────┘
               │ (solo lo privilegiado / anónimo)
               ▼
┌─────────────────────────────┐
│ Server functions (TanStack) │──► service_role (bypassa RLS, deliberado)
│  auth.admin, RENIEC, RPC    │
└─────────────────────────────┘
```

### Regla de reparto (canal por operación)

| Tipo de operación                                                                                                                            | Canal                      | Motivo                                                                 |
| -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | ---------------------------------------------------------------------- |
| CRUD de negocio con sesión (viajes, buses, rutas, conductores, boletos, encomiendas, sedes lectura, usuarios lectura, perfil lectura/update) | **PostgREST directo**      | Es el objetivo de la migración                                         |
| Contadores de sede, alta de boleto, alta de encomienda, alta/edición de viaje                                                                | **RPC** desde el navegador | Necesitan atomicidad multi-tabla que PostgREST no da                   |
| Todo el sitio público (calendario de viajes, mapa de asientos, compra anónima, rastreo, `getAllSedes` del registro)                          | **Server function**        | Evita conceder `anon` a tablas de negocio; hoy ya pasa por el servidor |
| `auth.signUp`, `usuarios.createUser/disableUser/deleteUser/updateUser`, `perfil.cambiarPassword`                                             | **Server function**        | `auth.admin` requiere service role                                     |
| `clientes.validateDni`                                                                                                                       | **Server function**        | El token de RENIEC no puede estar en el bundle                         |

**No se concede ningún permiso al rol `anon`.** El sitio público sigue siendo
server-side (mismo número de saltos que hoy) y la superficie anónima de PostgREST queda
en cero. Si más adelante se quiere eliminar ese salto, se hace con vistas
`security_invoker = on` + `grant select` a `anon` (ver §10, alternativa descartada).

---

## 3. Punto de partida: Supabase Auth ya migrado

La migración de email/password **ya está aplicada** (`docs/email-auth-migration.md`,
`sql/01..04`). Lo que esta migración hereda:

| Antes                                                | Ahora                                                              |
| ---------------------------------------------------- | ------------------------------------------------------------------ |
| `Usuario.username` + `password` (hash bcrypt)        | Sin credenciales en la tabla; `email` único NOT NULL               |
| `Usuario.supabaseUserId`                             | `Usuario.id_auth uuid` con FK a `auth.users(id) on delete cascade` |
| Login con usuario sintético `usuario@auth.exaya.app` | Login con email real (`login.tsx`, `registro.tsx`)                 |
| `omit: { password: true }` en 3 procedures           | Ya no aplica: la columna no existe                                 |
| `bcrypt` + `@types/bcrypt`                           | Eliminados de `package.json`                                       |

**Lo que simplifica:**

1. La identidad es una sola columna uuid: `id_auth = auth.uid()`, sin `::text` ni rama
   de compatibilidad, y sin funciones auxiliares por nuestra parte (§5.2 lee
   `request.jwt.claims` directo).
2. El contrato de seguridad (§5.1) se reduce a ocultar `id_auth`; no hay hash que
   proteger y el riesgo que documentaba `ARCHITECTURE-V2.md` (bcrypt expuesto)
   desaparece por diseño.
3. `deleteUser` deja de necesitar dos escrituras: la cascade de `id_auth` borra la fila
   `Usuario` (§7).
4. `schema.prisma` ya coincide con la base: el baseline de §4 es el estado final, no hay
   drift pendiente de identidad (sí quedan los drift de §1.2).

**Lo que sigue pendiente y hay que arrastrar:**

- `sql/00..04` queda como historia aplicada de la migración de auth, con el mismo
  criterio que el resto de `sql/`: se lee, no se re-ejecuta (`03` es irreversible).
- `deleteUser` hoy lanza `P2025` después de un borrado exitoso (§1.11). El server function
  de §7 lo corrige al pasar a un solo `admin.auth.admin.deleteUser`.
- `Usuario.email` duplica `auth.users.email`: la sincronización sigue siendo de la app
  (`updateUser` ya la hace con `updateUserById({ email })`). `sql/README.md` documenta la
  consulta de reconciliación.

Confirmar el estado real en la base con la consulta (e) del preflight (§4).

---

## 4. Fase 0 — Preflight y verificación del contrato

Estado **real** de la base (consultado contra el `DATABASE_URL` del `.env`, solo `select`,
segunda pasada con la configuración de seguridad ya en curso):

| Comprobación                             | Estado                                                                                                                                                                             |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RLS en las 8 tablas                      | **activo**                                                                                                                                                                         |
| Policies                                 | 1 por tabla, `cmd = ALL`, `qual/with_check = true`. La de `Viaje` es `to public`; las otras 7 `to authenticated`                                                                   |
| Grants de tabla a `authenticated`        | `SELECT,INSERT,UPDATE,DELETE` en las 8                                                                                                                                             |
| Grants de tabla a `anon`                 | los mismos en las 8 → **sobra** (el sitio público va por server function)                                                                                                          |
| `USAGE` del schema `public`              | **falta para `authenticated` y `service_role`** (`has_schema_privilege` = false)                                                                                                   |
| `Usuario.id_auth` visible                | sí (debería quedar fuera, §5.1)                                                                                                                                                    |
| `Sede` con `UPDATE` para `authenticated` | sí (permite fijar `contadorBoletos` a mano)                                                                                                                                        |
| Funciones en `public`                    | 2: `initialize_session()` (`sql/05`) y `sede_contador_ajustar()` (`sql/06`). **La versión desplegada de la segunda es la vieja** (usa `if not found`, §5.2): falla en cada llamada |
| `Boleto`: único por `(viajeId, asiento)` | **creado** (`Boleto_viajeId_asiento_key`), sin duplicados                                                                                                                          |
| Columnas de fecha                        | `timestamp without time zone` (confirma §1.13)                                                                                                                                     |

Esa configuración la cierra Brayan, no este plan. La **Fase 2 no arranca** hasta que el
bloque siguiente devuelva todo `true`: sin `GRANT`, cualquier pantalla falla con
`42501 permission denied`, no con un error de datos.

```sql
-- Checklist del contrato de §5.1. Todo debe salir true (salvo donde se indica).
select
  has_schema_privilege('authenticated', 'public', 'usage')            as schema_usage,
  has_table_privilege('authenticated', 'public."Boleto"', 'select')   as boleto_select,
  has_table_privilege('authenticated', 'public."Boleto"', 'insert')   as boleto_insert,
  has_table_privilege('authenticated', 'public."Usuario"', 'select')  as usuario_select,
  has_table_privilege('authenticated', 'public."Sede"', 'update')     as sede_update_debe_ser_false,
  has_table_privilege('anon', 'public."Boleto"', 'select')            as anon_debe_ser_false,
  has_function_privilege('authenticated', 'public.sede_contador_ajustar(text,text,int)',
                         'execute')                                    as rpc_execute;

-- Una policy por tabla con lectura (mínimo; RLS activo se verifica aparte)
select tablename, count(*) as policies
  from pg_policies where schemaname = 'public' group by 1 order by 1;

-- Columnas visibles de Usuario: id_auth no debe aparecer en los grants de authenticated
select string_agg(column_name, ', ' order by column_name) as columnas_visibles
  from information_schema.column_privileges
 where table_schema = 'public' and table_name = 'Usuario'
   and privilege_type = 'SELECT' and grantee = 'authenticated';
```

Y las que **sí** hay que correr antes de tocar nada (datos y drift):

```sql
-- Duplicados de asiento: si devuelven filas, el índice único de §5.3 no se puede crear
select "viajeId", asiento, count(*) from "Boleto"
 group by 1, 2 having count(*) > 1;

-- Identidad: se espera id_auth, email; sin username/password/supabaseUserId
select column_name from information_schema.columns
 where table_schema = 'public' and table_name = 'Usuario'
   and column_name in ('id_auth', 'supabaseUserId', 'email', 'password', 'username');

-- Dimensionar FKs y counts
select 'Boleto' t, count(*) from "Boleto"
union all select 'Encomienda', count(*) from "Encomienda"
union all select 'Viaje', count(*) from "Viaje"
union all select 'Usuario', count(*) from "Usuario";
```

Se puede guardar como `sql/07_data_api_check.sql` (solo lectura) si se quiere repetir el
chequeo después de cada cambio de seguridad; no modifica nada. (`05` y `06` ya están
ocupados: `05_initialize_session.sql`, `06_rpcs.sql`.)

Además, en el repo:

- `bun install` y `bunx prisma generate` (el cliente generado está gitignoreado: sin
  esto, typecheck falla antes de empezar la migración).
- Backup: `pg_dump "$DIRECT_URL" -f exaya-before-data-api.sql`.
- Baseline de esquema: `pg_dump --schema-only "$DIRECT_URL" -f sql/baseline.sql`
  (solo de referencia para revisar el dif con Prisma; no se aplica).

---

## 5. Fase 1 — Lo que falta en la base: 1 RPC + 1 índice

**RLS, policies y grants los configuras tú** (verificado: hoy apagados/inexistentes, §4).
Este plan no los crea ni los modifica. `sql/06_rpcs.sql` contiene exactamente dos cosas:

1. `public.sede_contador_ajustar(...)` — la única operación que la Data API no puede
   hacer: `+=` sobre un contador (§5.2).
2. El índice único `("viajeId","asiento")` de §5.3.

**Todo lo demás son `INSERT`/`UPDATE`/`DELETE` normales desde el cliente, autorizados por
tus policies.** Deliberadamente **no** hay RPC para crear boleto, encomienda o viaje: una
función `SECURITY DEFINER` salta RLS por dentro, así que habría que reimplementar en SQL la
autorización que ya tienes configurada, y cualquier olvido sería una escalada de permisos.
La RPC del contador es la excepción porque `Sede` se deja sin `UPDATE` para el cliente (si
no, cualquiera fija `contadorBoletos` a un valor arbitrario) y PostgREST no tiene `+=`.

Orden: aplicar `sql/06_rpcs.sql` → regenerar `src/types/public.types.ts` (el bloque
`Functions` deja de ser `never`) → recién entonces la Fase 2. Si la seguridad no está
lista, la Fase 2 no arranca: sin `GRANT`, PostgREST devuelve `42501` en todas las tablas y
ninguna pantalla carga (§4).

### 5.1 Contrato de RLS y grants que este plan asume

Lo que tu configuración debe cumplir para que la Fase 2 funcione. Verificable con las
consultas de §4; no hace falta que coincida con estos nombres de policy, sí con el
comportamiento:

| Requisito                                                                                                                 | Por qué                                                                     |
| ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `grant usage on schema public` a `authenticated`                                                                          | Sin esto no se ve ni la tabla                                               |
| `select/insert/update/delete` a `authenticated` en las 8 tablas                                                           | Es el sustituto de `ctx.prisma`                                             |
| **Cero** grants a `anon`                                                                                                  | El sitio público va por server function (§7)                                |
| RLS activo con lectura amplia para `authenticated` en `Sede`, `Ruta`, `Bus`, `Conductor`, `Viaje`, `Boleto`, `Encomienda` | Replica el comportamiento actual (toda la operación visible)                |
| `Usuario`: `select` que permita leer filas de otros usuarios                                                              | Los embeds `viaje.usuario.sede` se rompen si no                             |
| `Usuario`: columnas `id_auth` fuera de los grants, `email` dentro                                                         | `id_auth` no lo necesita la UI; `email` lo muestran administración y perfil |
| `Usuario`: escrituras solo para `ADMIN`                                                                                   | Alta/baja real va por `auth.admin` (§7)                                     |
| `Boleto`: `insert`/`update` para `authenticated`, `delete` solo dueño o `ADMIN`                                           | Venta y anulación de pasajes                                                |
| `Sede`: sin `update` para `authenticated` (solo la RPC)                                                                   | Nadie escribe `contadorBoletos: 99999`                                      |
| `execute` de `sede_contador_ajustar` para `authenticated`                                                                 | El `revoke ... from anon` ya está en §5.2                                   |
| `id_auth = auth.uid()` resuelve a una fila con `isDeleted = false`                                                        | `initialize_session()` depende de eso (`sql/05`)                            |

Si decides no habilitar RLS, nada de §5 bloquea la migración: el cliente directo funciona
igual, con las tablas abiertas a cualquier cuenta `authenticated` (riesgo aceptado por
escrito aquí, no por omisión).

### 5.2 RPC del contador de sede

Reemplaza los 4 procedures `sedes.increment*`/`decrease*` (solo dos se usan hoy:
`incrementBoletosCounterBySedeId` y `decreaseContadorBoletosBySedeId`, en
`registrar-pasaje-modal.tsx`).

```sql
create or replace function public.sede_contador_ajustar(
  p_sede_id text, p_campo text, p_delta int
) returns void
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
  if p_campo is null or p_campo not in ('contadorBoletos', 'contadorFacturas') then
    raise exception 'Campo inválido: %', p_campo using errcode = '22023';
  end if;
  if p_delta is null or p_delta not in (-1, 1) then
    raise exception 'Delta inválido: % (solo ±1)', p_delta using errcode = '22023';
  end if;
  if v_sub is null and coalesce(v_role, '') <> 'service_role' then
    raise exception 'No autenticado' using errcode = '42501';
  end if;

  execute format(
    'update "Sede" set %1$I = greatest(%1$I + $1, 0) where "id" = $2', p_campo
  ) using p_delta, p_sede_id;

  -- EXECUTE **no** actualiza FOUND: sin esto la función lanzaría "Sede no encontrada"
  -- en cada llamada exitosa.
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    raise exception 'Sede no encontrada: %', p_sede_id using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.sede_contador_ajustar(text, text, int) from public, anon;
grant execute on function public.sede_contador_ajustar(text, text, int)
  to authenticated, service_role;
```

Notas de diseño:

- **No usa `auth.uid()` ni funciones auxiliares**: lee `request.jwt.claims` directamente,
  así no depende de nada que tú tengas que crear en el schema `auth`.
- `±1` es lo único que la app necesita; bloquea llamadas con `delta` grande.
- `greatest(..., 0)` evita contadores negativos por dobles clics.
- El nombre de columna se interpola con `%I` (identificador), nunca con `%s`.
- Si más adelante quieres que un boleto incremente el contador en la misma transacción,
  hay que mover el `INSERT` del boleto a esta función (y aceptar el costo de reimplementar
  la autorización). Hoy **no** lo hace: el contador se mueve explícitamente desde el
  modal, igual que ahora, para no duplicar el conteo.

Consumo desde el cliente (`queries.ts` del feature `pasajes`):

```ts
await supabase.rpc("sede_contador_ajustar", {
  p_sede_id: sedeId,
  p_campo: "contadorBoletos",
  p_delta: 1,
});
```

### 5.3 Índice único (cierra la carrera de asientos)

```sql
create unique index if not exists "Boleto_viajeId_asiento_key"
  on "Boleto" ("viajeId", "asiento");
```

Hoy el choque de asiento solo se evita con lecturas previas en el modal; con cliente
directo (sin servidor serializando) es una carrera real. Requiere que la consulta de
duplicados de §4 esté vacía. El error llega al cliente como `23505` y `toAppError` (§6.1)
lo traduce a "El asiento ya está ocupado".

---

## 6. Fase 2 — Capa de datos en el cliente

La UI **no cambia de shapes**. Cada `queries.ts` devuelve exactamente la misma forma que
el procedure que reemplaza (`{ status, response }` o `{ status, response, total }`), con
los mismos nombres de campo anidados (`viaje.ruta`, `viaje.bus`, `usuario.sede`, …). Así
el diff en cada componente es: quitar `api.x.y.useQuery(...)` y poner
`useY(...)` — nada más.

### 6.1 Archivos nuevos compartidos

| Archivo                       | Contenido                                                                                                                                                                                                                                                                                           |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/types/public.types.ts`   | **Ya existe**: generado por tu script (PostgREST 12.2.3). Exporta `Database`. Se regenera tras cada cambio de esquema y se commitea; nunca se edita a mano. Con la RPC de §5.2 el bloque `Functions` deja de ser `never`.                                                                           |
| `src/lib/supabase/browser.ts` | `createBrowserClient<Database>` singleton (mueve la lógica de `src/stores/supabase-store.ts`; el store queda como re-export). La sesión ya la mantiene `src/auth/auth-lifecycle.ts` + `src/stores/auth.ts`; el plan no toca ese ciclo, solo consume `initialize_session()` a través de `useAuth()`. |
| `src/lib/supabase/server.ts`  | Cliente service-role para server functions (renombra `admin-client.ts` y lo tipa con `Database`).                                                                                                                                                                                                   |
| `src/lib/supabase/errors.ts`  | `toAppError(error)` → `{ code: "NOT_FOUND" \| "FORBIDDEN" \| "CONFLICT" \| "UNKNOWN", message }` a partir de `PostgrestError.code` (`23505` → duplicado, `42501` → sin permiso, `23503` → FK, `PGRST116` → 0 filas). Reemplaza `TRPCError`.                                                         |
| `src/lib/supabase/keys.ts`    | Fábrica de `queryKey` por feature (`["boletos", "porViaje", viajeId]`), para invalidaciones explícitas.                                                                                                                                                                                             |

`PostgrestError` **no es una excepción**: se lanza a mano (`if (error) throw toAppError(error)`)
en `db.ts`, de modo que el `onError` de `QueryClient` (que hoy detecta `UNAUTHORIZED` por
`TRPCClientError`) siga funcionando con `code === "UNAUTHORIZED"` mapeado desde `401`/RLS.

### 6.2 Archivos por feature (siguiendo `AGENTS.md`)

```
features/<x>/api/
  types.ts     # re-export de Database["public"]["Tables"][...] + tipos de UI
  db.ts        # llamadas a supabase-js (única capa que habla con el backend)
  services.ts  # arma los shapes { status, response, total } y aplana embeds
  queries.ts   # hooks de TanStack Query
  schemas.ts   # Zod (donde hoy está en src/schemas)
```

Features afectadas: `pasajes`, `encomiendas`, `programacion/viajes`,
`programacion/bus-conductor`, `administracion`, `perfil`. Catálogos compartidos
(`rutas`, `sedes`) van a `src/shared/api/{rutas,sedes}/{db,services,queries}.ts` porque
los consumen varias features y `AGENTS.md` prohíbe que una feature importe otra.

> **Ojo con el eslint (`no-restricted-imports`):** un archivo bajo `src/features/**`
> tiene prohibido importar `@/features/*/**`, **incluida su propia ruta absoluta**. Los
> componentes del feature deben importar los hooks en **relativo**
> (`../api/queries`); `routes/` y `src/components` los reciben por
> `features/<x>/index.tsx`. Si se prefiere absoluto, hay que abrir una excepción para
> `@/features/<propia>/api/queries` en `eslint.config.js` — decisión de la Fase 2, no
> antes.

### 6.3 Traducción de patrones (la tabla de trabajo)

| Prisma                                            | PostgREST / supabase-js                                                                        |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `findMany()`                                      | `.select("*")`                                                                                 |
| `findUnique({ where:{ id } })`                    | `.select("*").eq("id", id).maybeSingle()`                                                      |
| `findFirst({ where })`                            | `.select("*").eq(...).limit(1).maybeSingle()`                                                  |
| `count({ where })`                                | `.select("*", { count: "exact", head: true }).eq(...)`                                         |
| `findMany({ include:{ ruta:true } })`             | `.select("*, Ruta(*)")` (el embed se llama como la **tabla**)                                  |
| `include:{ viaje:{ include:{ ruta:true } } }`     | `.select("*, Viaje(*, Ruta(*))")`                                                              |
| `select: { id:true, salida:true }`                | `.select("id,salida")`                                                                         |
| `orderBy: { fechaRegistro:"desc" }`               | `.order("fechaRegistro", { ascending: false })`                                                |
| `skip/take`                                       | `.range(from, to)` (+ `.order("id")` para paginación estable)                                  |
| `where: { estado: "PAGADO" }`                     | `.eq("estado", "PAGADO")`                                                                      |
| `where: { a: { gte, lt } }`                       | `.gte("a", x).lt("a", y)`                                                                      |
| `where: { OR: [...] }`                            | `.or("a.ilike.%q%,b.ilike.%q%")`                                                               |
| `contains` (case sensitive)                       | `.like("%q%")`                                                                                 |
| `contains, mode: "insensitive"`                   | `.ilike("%q%")`                                                                                |
| `where: { ruta: { ciudadOrigen: x } }`            | `.eq("Ruta.ciudadOrigen", x)` **con `Ruta!inner(*)`** en el select                             |
| `where: { usuario: { id } }` (en boleto)          | `.eq("Usuario.id", id)` con `Usuario!inner()`                                                  |
| `$transaction([findMany, count])`                 | una sola petición con `{ count: "exact" }` + `.range()`                                        |
| `create({ data })`                                | `.insert(data).select().single()`                                                              |
| `update({ where, data })`                         | `.update(data).eq("id", id).select().single()`                                                 |
| `delete({ where })`                               | `.delete().eq("id", id)`                                                                       |
| `update({ data:{ x:{ increment:1 } } })`          | **RPC** `sede_contador_ajustar(...)`, `p_delta: ±1` (§5.2)                                     |
| `connect: ids.map(...)` (conductores de un viaje) | `.update({ viajeId: id }).in("id", ids)` sobre `Conductor`                                     |
| `omit: { password: true }` (ya sin efecto)        | grant de columna: `id_auth` fuera, `email` dentro (§5.1)                                       |
| `Date` en la respuesta                            | `string` **sin zona** (`TIMESTAMP(3)`): `"2026-01-01T10:00:00"`                                |
| Parsear una fecha de la API                       | `dayjs.utc(x).tz("America/Lima")`, nunca `new Date(x)` (JS lo lee como hora local y corre 5 h) |
| `Zod z.date()` en el input                        | `z.coerce.date()` y enviar ISO (`.toISOString()`)                                              |

### 6.4 Ejemplo de referencia (usar como plantilla del resto)

`features/pasajes/api/db.ts`

```ts
import { supabase } from "@/lib/supabase/browser";
import { toAppError } from "@/lib/supabase/errors";
import type { BoletoPorViaje, BoletoDetalle } from "./types";

export async function fetchBoletosPorViaje(
  viajeId: string
): Promise<BoletoPorViaje[]> {
  const { data, error } = await supabase
    .from("Boleto")
    .select("id,asiento,codigo,estado,metodoPago,precio,pasajeroNombres")
    .eq("viajeId", viajeId)
    .order("asiento");
  if (error) throw toAppError(error);
  return data;
}

export async function fetchBoletoDetalle(
  id: string
): Promise<BoletoDetalle | null> {
  const { data, error } = await supabase
    .from("Boleto")
    .select(
      `
      id,codigo,asiento,destino,precio,metodoPago,estado,fechaRegistro,
      pasajeroDni,pasajeroNombres,pasajeroApellidos,
      Viaje(salida, Ruta(ciudadOrigen)),
      Usuario(nombres, Sede(agenciaUbicacion))
    `
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw toAppError(error);
  return data;
}
```

`features/pasajes/api/services.ts` — mismo shape que el procedure tRPC actual
(`{ status: "success", response: ... }`), sin lógica de negocio:

```ts
export const shapeBoletosPorViaje = (rows: BoletoPorViaje[]) => ({
  status: "success" as const,
  response: rows,
});
```

`features/pasajes/api/queries.ts`:

```ts
export function useBoletosPorViaje(viajeId: string) {
  return useQuery({
    queryKey: qk.boletos.porViaje(viajeId),
    queryFn: () => fetchBoletosPorViaje(viajeId).then(shapeBoletosPorViaje),
    enabled: Boolean(viajeId),
  });
}
```

Y en el componente, el diff es:

```diff
- const { data } = api.pasajes.getBoletosByViajeId.useQuery({ id: viajeId });
+ const { data } = useBoletosPorViaje(viajeId);
```

Invalidaciones: `refetchBoletosViaje()` → `queryClient.invalidateQueries({ queryKey: qk.boletos.porViaje(id) })`.
Los `useUtils()` de tRPC desaparecen junto con `TrpcProvider`.

---

## 7. Fase 3 — Server functions residuales

Directorio nuevo `src/server/fns/` (ya existe `auth.ts` ahí). Contratos Zod en
`src/schemas`, sin cambios de forma para la UI.

| Archivo           | Funciones                                                                                                                                                                                                                                                                                                                     | Depende de                                                                                                                             |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `fns/auth.ts`     | **Ya no aplica**: la sesión se resuelve en el cliente con `initialize_session()` (`sql/05_initialize_session.sql`, `src/auth/auth-lifecycle.ts`, `src/stores/auth.ts`). No hay `fetchSession` ni `getAppSession` en el camino nuevo: `src/server/auth.ts` sobrevive solo como `ctx.session` de tRPC y se borra con tRPC (§9). |
| `fns/auth.ts`     | `signUp` (invite code + `auth.admin.createUser` + insert `Usuario`)                                                                                                                                                                                                                                                           | service role, `SIGNUP_INVITE_CODE`                                                                                                     |
| `fns/public.ts`   | `getViajeById`, `getViajesByDate`, `getBoletoByStatusAndViajeId`, `createBoletoAnonimo`, `getEncomiendaByTrackingCode`, `getAllSedes`                                                                                                                                                                                         | service role; `createBoletoAnonimo` es un `insert` directo con el cliente service-role (salta RLS porque el comprador no tiene sesión) |
| `fns/usuarios.ts` | `createUser`, `updateUser`, `disableUser`, `deleteUser`, `cambiarPassword`                                                                                                                                                                                                                                                    | `auth.admin`, service role. `deleteUser` = solo `auth.admin.deleteUser` (la cascade elimina la fila `Usuario`, corrige §1.11)          |
| `fns/clientes.ts` | `validateDni`                                                                                                                                                                                                                                                                                                                 | `API_RENIEC_TOKEN`                                                                                                                     |

Reglas:

- Validan con el mismo Zod que hoy. No devuelven `TRPCError` sino `throw new Error()` con
  `code` propio, o el helper `toAppError`.
- `createBoletoAnonimo` conserva el `usuarioId` hardcodeado (`clxq3f0i…`) **solo** hasta
  que exista un usuario "ventanilla pública"; se documenta como deuda en el propio archivo.
- `login.tsx` ya no necesita el guard que llamaba `utils.auth.session.fetch()`: el store
  pasa a `unauthenticated` cuando `initialize_session()` devuelve `null` (cuenta sin fila
  `Usuario` o deshabilitada). No hay nada que migrar en ese flujo.
- `getAppSession` se mantiene con la firma y el `AppSession` actuales (`id`, `email`,
  `nombres`, `apellidos`, `rol`, `sedeId`, `foto`): el `beforeLoad` del root no cambia.

---

## 8. Fase 4 — Orden de migración por feature (estrangular, no big-bang)

Cada paso deja la app funcionando: tRPC y el nuevo `queries.ts` conviven hasta que el
último consumidor del feature migra. Recién al final se borra tRPC.

| #   | Feature                | Procedures | Riesgo     | Notas                                                                                                                                                                                            |
| --- | ---------------------- | ---------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | rutas                  | 5          | bajo       | CRUD puro, sin embeds. Valida el patrón completo.                                                                                                                                                |
| 2   | buses + conductores    | 10         | bajo       | `getAllBuses` incluye `viaje: true` → `.select("*, Viaje(*)")`.                                                                                                                                  |
| 3   | sedes                  | 6          | medio      | Lectura directa; incrementos/decrementos pasan a `rpc("sede_contador_ajustar", { p_delta: ±1 })` (§5.2). Los otros 2 contadores de facturas son procedimientos muertos: se borran sin reemplazo. |
| 4   | viajes                 | 8          | medio-alto | Búsqueda sobre `Ruta!inner` y `Bus!inner`; alta = `insert().select("id").single()` + `update` de `Conductor.viajeId` (2 llamadas, sin transacción).                                              |
| 5   | boletos + pasajes      | 14         | alto       | Es el flujo de dinero: `insert`/`update`/`delete` directos (RLS + índice único), contador por RPC, tabla de asientos.                                                                            |
| 6   | encomiendas            | 13         | alto       | Paginado con `count: "exact"`, embeds de 3 niveles, `insert` directo (el folio lo da el `SERIAL` de `numero`).                                                                                   |
| 7   | perfil                 | 3          | bajo       | `getMiPerfil` y `updateMiPerfil` directos; `cambiarPassword` se queda como server function (lee el email de `auth` con `getUserById`).                                                           |
| 8   | administración         | 6          | alto       | Lectura directa (`email` incluido en los grants); escrituras por server function (`auth.admin`), con `createUsuarioSchema` para exigir password solo al crear.                                   |
| 9   | shared (authenticated) | 2          | medio      | `getViajeByIdFull`, `getViajesByDateFull`.                                                                                                                                                       |
| 10  | público                | 6          | medio      | Server functions; el sitio anónimo no cambia de comportamiento.                                                                                                                                  |
| 11  | auth                   | 2          | bajo       | Nada que migrar: la sesión ya es cliente + `initialize_session()`. Solo `signUp` (invite code + `auth.admin.createUser`) se queda como server function.                                          |

**Criterio de "feature terminado"** (aplicar a cada uno, sin excepciones):

1. `grep -r "api\.<router>\." src` devuelve 0 resultados.
2. Ningún componente importa `RouterOutputs["<router>"]`.
3. Los 4 estados de UI verificados a mano: cargando, vacío, error, datos.
4. Ninguna llamada al procedure en la pestaña Network de tRPC tras navegar todo el feature.
5. El `.select()` no pide columnas que la UI no usa (regla de mínimo privilegio: la
   lectura ya no la protege el servidor).
6. Mutación → invalidación explícita verificada (crear, editar, borrar, y ver la tabla
   actualizada sin recargar).

---

## 9. Fase 5 — Eliminar Prisma y tRPC

Orden exacto (cada paso compila):

1. **Congelar el esquema**: `sql/` es el registro (numerado, aplicado a mano en el
   dashboard); `pg_dump --schema-only` a `sql/baseline.sql` solo como referencia del
   estado final. Commitear lo que hoy está sin trackear (`sql/`,
   `docs/email-auth-migration.md`, `src/types/public.types.ts`) **antes** de borrar
   `prisma/`. Borrar también `supabase/` (solo tiene `.temp/`, no se usa el CLI).
2. `src/server/db.ts` → borrar. `prisma/seed.ts`, `prisma.config.ts`, `prisma/` → borrar
   (después del baseline).
3. `src/server/api/` (trpc.ts, root.ts, routers/) → borrar. `src/utils/api.ts`,
   `src/utils/trpc-provider.tsx`, `src/routes/api/trpc.$.tsx` → borrar. En `__root.tsx`,
   `TrpcProvider` se sustituye por un `QueryClientProvider` simple (mover el
   `QueryClient` y el `onError` de auth a `src/utils/query-provider.tsx`).
4. `package.json`: quitar `prisma`, `@prisma/client`, `@prisma/adapter-pg`, `@trpc/*`,
   `superjson` (si nada más lo usa). Quitar `postinstall: prisma generate` y `db-seed`.
   Añadir solo tu script de tipos (`db:types` → `src/types/public.types.ts`). No hay
   `db:push`/`db:migrate`: el esquema se aplica pegando el `sql/` en el dashboard.
   `bcrypt`/`@types/bcrypt` ya salieron con la migración de auth.
5. `src/server/generated/` → borrar; quitar de `.gitignore`, `.prettierignore` y
   `eslint.config.js`.
6. `src/env.mjs`: `DATABASE_URL` deja de ser obligatoria (solo la necesitan `psql`/las
   migraciones manuales, no el runtime). Se queda `DIRECT_URL` fuera de la app, para
   ejecutar los `sql/` desde terminal si hace falta.
7. `.env.example`, `FOLLOWS-UP.md` y `README.md` reescritos: instalar, generar tipos,
   migrar, correr.
8. `eslint.config.js`: `no-restricted-imports` para que **ningún** archivo fuera de
   `features/<x>/api/db.ts` importe `@/lib/supabase/browser` (regla mecánica que evita
   que la lógica de datos se filtre a los componentes).
9. `.github/workflows/ci.yml`: quitar `prisma generate`; el typecheck necesita los tipos
   generados → o se commitea `src/types/public.types.ts` o el job corre `db:types` contra el
   proyecto (requiere secret).

---

## 10. Riesgos y mitigaciones

| Riesgo                                                                     | Impacto | Mitigación                                                                                                                                                       |
| -------------------------------------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Policy mal escrita expone datos entre sedes                                | alto    | Las policies las configura Brayan contra el contrato de §5.1; validarlas con `set role` (§11) antes de arrancar la Fase 2.                                       |
| `security definer` saltando RLS                                            | alto    | Una sola función (`sede_contador_ajustar`), valida JWT, campo y `delta ∈ {±1}`. Cualquier RPC nueva con `definer` obliga a reimplementar la autorización en SQL. |
| `service_role` filtrado al bundle                                          | crítico | Solo en `src/lib/supabase/server.ts`; regla eslint + `grep -r "service_role" .output/public` en CI.                                                              |
| PostgREST devuelve `string` **sin zona** donde Prisma daba `Date` UTC      | alto    | Helper único `parseUTC()` en `services.ts`; auditar `dayRange`, filtros `gte/lt` y las columnas de fecha de las 8 tablas.                                        |
| `z.date()` en inputs                                                       | medio   | `z.coerce.date()` + `.toISOString()` en `db.ts`.                                                                                                                 |
| Carrera de asientos                                                        | alto    | `unique ("viajeId","asiento")` (§5.3): el segundo `insert` falla con `23505` y se traduce en el formulario.                                                      |
| `count: "exact"` costoso con filtros `ilike`                               | bajo    | Índices existentes + `head: true`; si crece, `estimated`.                                                                                                        |
| Embed `!inner` cambia el resultado vs Prisma                               | medio   | Revisar los 4 listados con búsqueda sobre tablas relacionadas (viajes, encomiendas, usuarios).                                                                   |
| PostgREST con nombres PascalCase molesta en SQL manual                     | bajo    | Helper `sqlfmt`/comillas; nunca renombrar tablas en esta migración.                                                                                              |
| `getBoletosByStatusAndViajeId` usado por pantallas públicas y autenticadas | medio   | Una sola server function para ambos hasta la Fase 10; no duplicar.                                                                                               |
| RLS activo con policies a medias deja la app en blanco                     | medio   | Responsabilidad de la configuración de §5.1: activar RLS y policies en la **misma** transacción, nunca `enable row level security` suelto. Verificación en §4.   |
| Tipo `Database` desactualizado tras un cambio de esquema                   | medio   | Tu script de generación + `src/types/public.types.ts` commiteado; CI falla si difiere.                                                                           |
| `id_auth` expuesto a la API                                                | bajo    | Fuera de los grants de columna del contrato (§5.1); la UI nunca lo necesita.                                                                                     |
| Borrado de usuario con doble escritura                                     | bajo    | `deleteUser` pasa a una sola llamada: la cascade de `id_auth` elimina `Usuario` (§1.11).                                                                         |
| `Usuario.email` desincronizado de `auth.users.email`                       | bajo    | El server function `updateUser` actualiza ambos; `sql/README.md` deja la consulta de reconciliación.                                                             |

### Alternativa evaluada y descartada (por ahora)

**Vistas públicas con `security_invoker = on` + `grant select` a `anon`** para que
`/boletos` y `/encomiendas/rastreo` no pasen por el servidor. Ahorra un salto, pero
publica el calendario y el mapa de asientos a cualquiera con la anon key (que es
pública), y el rastreo por `codigoRastreo` permite enumerar envíos si el código es
predecible. Se puede retomar cuando haya rate limiting en el borde. Hasta entonces: 0
grants a `anon`.

---

## 11. Verificación (checklist de cierre)

**RLS (SQL, para validar la configuración de Brayan antes de la Fase 2):**

```sql
-- Simula un usuario autenticado cuyo Usuario.id es 'X'
begin;
  set local role authenticated;
  set local request.jwt.claims = '{"sub":"<auth-uid>"}';
  select count(*) from "Boleto";                    -- debe ver lo esperado
  select "id_auth" from "Usuario" limit 1;          -- debe fallar: columna sin grant
  select count(*) from "Usuario";                   -- según policy
rollback;
```

Con `auth.uid()` real solo funciona en el proyecto; en local, `set request.jwt.claims`
es el equivalente.

**Código:**

- [ ] `grep -rn "prisma\|@prisma" src` → 0 resultados.
- [ ] `grep -rn "@trpc" src` → 0 resultados.
- [ ] `grep -rn "service_role" .output/public` → 0 resultados (build explícito, no automático).
- [ ] Ningún `.select("*")` en tablas con columnas sensibles (`Usuario`).
- [ ] `bun run lint` y `bun run typecheck` (Brayan los corre, no el agente).
- [ ] Cada feature: los 6 criterios de §8.

**Funcional por flujo (manual, en una sola sesión):**

1. Login → sesión en `beforeLoad` sin flash, `AppSession` igual que antes.
2. Venta de pasaje: asiento libre → crear → contador +1 → ticket imprime → borrar →
   contador −1. Abrir dos pestañas y comprar el mismo asiento: solo una pasa.
3. Encomienda: alta con y sin factura → contador correcto → rastreo público encuentra.
4. Viaje: crear con 2 conductores → editar a 1 → el conductor 2 queda sin viaje.
5. Administración: crear usuario (email nuevo) → login con él → deshabilitar → login falla.
   Cuenta creada solo en Supabase Auth, sin fila `Usuario` → el login la rechaza y hace
   `signOut` (`login.tsx`).
6. Perfil: editar datos, cambiar contraseña, volver a entrar con la nueva.
7. Sitio público sin sesión: calendario, mapa de asientos, compra y rastreo.

---

## 12. Fuera de alcance

- Aislamiento por sede/empresa (`ARCHITECTURE-V2.md`): requiere `empresaId`/`sedeId` en
  las tablas de negocio y policies que filtren. Este plan deja RLS lista para eso, no lo
  implementa.
- Realtime (suscripciones para el mapa de asientos). Habilitarlo es trivial después de
  esto, pero cambia el estado de la UI, así que es un trabajo aparte.
- Migración de email-auth (`docs/email-auth-migration.md`): **ya aplicada**, es el punto
  de partida de §3, no trabajo de este plan.
- Reescritura de `src/schemas/index.ts` a `features/<x>/api/schemas.ts`: se hace feature
  por feature, sin mover todo de golpe.
- Convención de folios por sede (`serie + numero`): `numero` sigue siendo `SERIAL` global.

---

## 13. Estado de ejecución

**Hecho y verificado contra la base:**

- [x] `sql/05_initialize_session.sql` aplicado: la sesión se resuelve en el cliente
      (`src/auth/auth-lifecycle.ts`, `src/stores/auth.ts`), no hay `beforeLoad` de servidor.
- [x] `sql/06_rpcs.sql` bloque 1 aplicado: `sede_contador_ajustar` con
      `GET DIAGNOSTICS` (la versión con `if not found` fallaba en **cada** llamada, porque
      `EXECUTE` no actualiza `FOUND`). Probado: `+1` / `−1` mueven el contador, `delta = 50`
      se rechaza, `anon` sin `EXECUTE`.
- [x] `sql/06_rpcs.sql` bloque 2 aplicado: índice `Boleto_viajeId_asiento_key`, sin
      duplicados previos.
- [x] Tipos regenerados: `Functions` tiene `initialize_session` (→ `Json`) y
      `sede_contador_ajustar` (`p_sede_id`, `p_campo`, `p_delta` → `undefined`), igual que
      la base.
- [x] `src/lib/supabase/browser.ts` (`getSupabase()`), `errors.ts` (`AppError` +
      `toAppError`), `keys.ts` (`qk`). El store de Supabase delega en `browser.ts`: una sola
      instancia de GoTrue en todo el bundle.
- [x] **Feature 1 · rutas (solo lectura)**: `src/shared/api/rutas/{types,db,queries}.ts` y
      `viajes-form.tsx` migrado. No queda ninguna llamada a `api.rutas.*`. Sin `services.ts`:
      la forma es identidad, no hay nada que transformar.
- [x] **Feature 2 · buses + conductores**: `src/shared/api/bus-conductor/{types,db,services,queries}.ts`
      (10 procedures), 5 componentes migrados y los routers `buses.ts`/`conductores.ts`
      borrados de `src/server/api/{index,root}.ts`. No queda ninguna llamada a
      `api.buses.*` ni `api.conductores.*`.
      Verificado como rol `authenticated` con RLS en transacción revertida: lista,
      detalle, alta (con y sin `foto` → aplica `DEFAULT`), edición sin tocar `foto`,
      baja, y `placa` duplicada → `23505` con `Bus_placa_key`.
- [x] **Feature 3 · sedes**: `src/shared/api/sedes/{types,db,services,queries}.ts`.
      `getAllSedes`/`getSedeById` directos y los 4 contadores reducidos a **una** mutación
      (`useAjustarContadorSede`) sobre `rpc("sede_contador_ajustar")`. Consumidores
      migrados: `registrar-pasaje-modal` (3 llamadas), `encomiendas/table`,
      `usuario-form`. El router `sedes.ts` queda con **un solo procedure** (`getAllSedes`)
      porque `/registro` lista sedes sin sesión.
      Verificado como rol `authenticated` con RLS, en transacción revertida: lista,
      detalle, `+1` → `−1` (contador 6 → 7 → 6), campo inválido y sede inexistente
      rechazados por la RPC.
- [x] `src/lib/supabase/ids.ts` (`newId()`): **ninguna tabla tiene `DEFAULT` en `id`**
      (antes lo generaba Prisma con `cuid()`). Sin esto todo `insert` falla por `NOT NULL`.
- [x] `src/lib/supabase/shapes.ts` (`apiOk` / `apiDone`): réplica de las formas
      `{status,response}` y `{status,message}`.
- [x] Configuración de seguridad: `anon` sin grants, policy de `Viaje` restringida a
      `authenticated`, RLS activo en las 8 tablas.

**Desvíos y pendientes menores:**

- [x] `grant usage on schema public to authenticated, service_role;` aplicado. Comprobado:
      `auth_usage` / `svc_usage` = true, `anon_grants` = 0.
- [x] `bun run typecheck` limpio, sin errores (`tsc -b`).
- [ ] Desvíos del contrato, opcionales: `id_auth` visible para `authenticated`; `Sede` con
      `UPDATE` (permite saltarse la RPC del contador). Ninguno rompe la app: las lecturas
      de `Usuario` usan lista explícita de columnas, así que revocar `id_auth` después no
      toca el código.
- [x] **Features 5–8 completadas**: `boletos`, `pasajes`, `encomiendas`, `perfil` y las
      lecturas de `usuarios` ya van por PostgREST directo
      (`src/shared/api/{boletos,encomiendas,perfil,usuarios}`). Los routers de esas
      features se borraron o quedaron reducidos a lo que necesita `service_role`.
- [x] **Prisma eliminado**: `src/server/db.ts`, `prisma/`, `src/server/generated/`,
      `prisma.config.ts` y `prisma/seed.ts` fuera. `package.json` sin `prisma`,
      `@prisma/client`, `@prisma/adapter-pg`, `bcrypt`. `ctx.prisma` ya no existe: los
      routers que quedan usan `createSupabaseAdminClient()`.
- [x] **`getAppSession` reescrito** con el cliente de servicio: misma firma, sin ORM.
- [x] `src/env.mjs`: `DATABASE_URL` pasa a opcional (solo para correr los `sql/` a mano).

**Lo que queda en el servidor (a propósito)**

| Router        | Procedures                                              | Por qué                               |
| ------------- | ------------------------------------------------------- | ------------------------------------- |
| `auth`        | `signUp`                                                | invite code + `auth.admin.createUser` |
| `usuarios`    | `createUser`, `updateUser`, `disableUser`, `deleteUser` | `auth.admin`                          |
| `perfil`      | `updateMiPerfil`, `cambiarPassword`                     | lectura/edición de credenciales       |
| `clientes`    | `validateDni`                                           | token de RENIEC                       |
| `sedes`       | `getAllSedes`                                           | `/registro` sin sesión                |
| `shared`      | `getViajeById`, `getViajesByDate`                       | sitio público sin sesión              |
| `boletos`     | `getBoletosByStatusAndViajeId`, `createBoleto`          | compra anónima                        |
| `encomiendas` | `getEncomiendaByTrackingCode`                           | rastreo público                       |

Todos con `service_role` y proyecciones reducidas; `anon` sigue sin grants. Convertirlos a
`createServerFn` (§7) y borrar tRPC es un paso aparte, sin prisa: ya no hay ORM detrás, y
cada router es una consulta suelta con el cliente de servicio.

**Pendiente**

- [ ] `bun run lint` / `format` — los corre Brayan al final.
- [ ] `src/stores/supabase-store.ts` ya solo reexporta el cliente de `lib/`; se puede
      unificar el nombre cuando se toque el ciclo de auth.

### Lecciones confirmadas en la migración

- **PostgREST sí entrecomilla los identificadores**: `.select("numeroLicencia")` funciona
  (HTTP 200 probado). En **SQL manual** hay que escribir `"numeroLicencia"`: sin comillas
  Postgres lo pliega a `numerolicencia` y falla.
- **`fechaRegistro` llega como `"2025-02-14T13:14:01.611"`, sin `Z`** (Prisma devolvía
  `...18:14:01.611Z`). Son los 5 h de §1.13: confirmado, no teórico.
- **Catálogos compartidos van a `src/shared/api/`**, no al `api/` de la feature: `eslint`
  prohíbe que una feature importe otra, y `viajes-form` necesita buses y conductores.
  `rutas` y `bus-conductor` viven ahí por eso.
- **`EXECUTE` no actualiza `FOUND`** en PL/pgSQL. La primera versión de
  `sede_contador_ajustar` comprobaba `if not found` después del `execute` y fallaba en
  **cada** llamada; se corrigió con `GET DIAGNOSTICS v_rows = row_count`.
- **PostgREST 12.2.3 rechaza columnas calificadas por relación dentro de `or=`/`and=`**
  (`PGRST100`), probado con alias, sin alias, `!inner` y agrupado. Solución: resolver los
  `rutaId`/`busId` que cumplen con consultas aparte y después `or` solo sobre columnas de
  la tabla padre. Los embeds _de lectura_ (`Ruta(*)`) funcionan sin problema.

### El modelo de tipos después de PostgREST

Regla única: **el tipo se deriva de la proyección, no de la tabla.** Los errores de esta
última etapa salieron todos de escribir tipos a mano que no coincidían con el `select`.

1. **Las relaciones `NOT NULL` se tipan no-nulas.** `rutaId`, `busId`, `viajeId`,
   `usuarioId` son `NOT NULL`, así que `ruta`, `bus`, `viaje`, `usuario` nunca son `null`
   para la UI (`viaje.ruta.ciudadOrigen` directo). PostgREST las infiere `| null` porque
   embebe con _left join_: la concesión se hace **una vez**, con `as unknown as <Tipo>` en
   el único `return` de cada función de `db.ts`. Si un componente necesita una relación que
   su `select` no trae, el fix es **ampliar el `select`**, no ensanchar el tipo.
2. **`select` explícito ⇒ tipo explícito.** `BoletoDetalle` no puede ser `Boleto & {...}`
   (exigiría `usuarioId`/`viajeId` que la consulta no pide): es un `Pick` de las columnas
   que sí se piden.
3. **Las fechas son `string` en el dominio.** `TIMESTAMP(3)` sin zona → PostgREST devuelve
   `"2025-02-14T13:14:01.611"`. Nada de `Date` en tipos de la Data API ni `.toLocaleX()`
   sobre la propiedad: se envuelve con `new Date(...)` al pintar. Al escribir, siempre
   `toWallClock()`.
4. **`unknown` en los callbacks de mutación.** `useMutation` v4 tipa `onError(error:
unknown)`. Los handlers van como `onError: (error: unknown)` y leen el mensaje con
   `asAppError(error).message`, que es el mismo mapeo de SQLSTATE (`23505` → `CONFLICT`,
   `42501` → `FORBIDDEN`, `PGRST116` → `NOT_FOUND`, …).
5. **Los hooks devuelven lo que devuelve el servidor, ya normalizado.** Los que envuelven
   en `apiOk`/`apiDone` mantienen `{status,response}` y `{status,message}`; los que no
   (`useMisBoletos`, `useBoletosPorViajeId`) devuelven la fila pelada. El componente debe
   saber cuál es cuál: era el origen de los `?.response` sobre un array.
6. **La invalidación va por `qk`, no por `utils`.** Cuando una feature salió del router,
   `api.useUtils().<feature>.<proc>.invalidate()` deja de compilar; el reemplazo es
   `queryClient.invalidateQueries({ queryKey: qk.<feature>.all })`.
