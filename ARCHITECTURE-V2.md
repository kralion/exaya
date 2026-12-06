# Arquitectura V2 — Aislamiento multi-tenant

> **Estado: plan únicamente.** Nada de lo descrito aquí está implementado. La
> aplicación actual sigue siendo de una sola empresa.

## 1. Situación actual (verificada en el código)

- **No existe una entidad de tenant/empresa.** `prisma/schema.prisma` define
  `Sede` con `agencia`, `serieBoleto`, `serieFactura` y contadores, pero no hay
  `Empresa` ni ninguna columna `tenantId`/`empresaId`.
- `Usuario` es el único modelo que referencia una `Sede` (`sedeId`). El resto de
  modelos de negocio (`Boleto`, `Encomienda`, `Viaje`, `Bus`, `Conductor`,
  `Ruta`) **no tienen ninguna relación con sede ni empresa**.
- **Los endpoints de negocio ya exigen sesión** (`protectedProcedure`) desde el
  06/12/2026, pero no filtran por sede ni por empresa: cualquier usuario
  autenticado sigue viendo los datos de toda la operación. Quedan públicos, a
  propósito, los necesarios para el sitio público: `shared.getViajeById`,
  `shared.getViajesByDate`, `boletos.getBoletosByStatusAndViajeId`,
  `boletos.createBoleto`, `clientes.validateDni`,
  `encomiendas.getEncomiendaByTrackingCode`, `sedes.getAllSedes`,
  `auth.session` y `auth.signUp`.
- Esos endpoints públicos devuelven **sólo los campos que el sitio público
  pinta**: `shared.getViajeById` expone `id`, `salida`, `estado`, `tarifas`, la
  ruta (origen/destino), el bus (`asientos`, `foto`) y los boletos reducidos a
  `id`/`asiento`/`estado`/`codigo`/`metodoPago`; ya no incluye encomiendas,
  conductores, pasajeros ni `usuarioId`.
  `shared.getViajesByDate` expone sólo `id`, `salida`, `tarifas`, la ruta
  (origen/destino), el bus (`placa`/`asientos`) y los boletos reducidos a
  `id`/`asiento`/`estado`; ya no incluye encomiendas ni datos del pasajero.
  `boletos.getBoletosByStatusAndViajeId` devuelve sólo `id`/`asiento`/`estado`.
  `boletos.getBoletosById` ya **exige sesión** (sólo lo usa el modal de
  impresión de boleto de las pantallas autenticadas) y devuelve sólo los campos
  del comprobante, sin el `Usuario` completo ni su `sede` completa. El detalle
  completo del viaje para el manifiesto y la edición vive en
  `shared.getViajeByIdFull`, y el de la programación del día (con boletos y
  encomiendas) en `shared.getViajesByDateFull`; ambos exigen sesión.
- El registro (`auth.signUp`) es **sólo por invitación**: exige un
  `SIGNUP_INVITE_CODE` configurado en el servidor y falla en cerrado (403) si no
  está definido. No sustituye al aislamiento: cualquier persona con el código
  crea una cuenta `USER` en la sede que elija.
- La autenticación es Supabase Auth con email sintético
  `username@auth.exaya.app` (`src/shared/auth/auth-email.ts`) y el vínculo a
  `Usuario.supabaseUserId`.

### Hallazgos verificados en producción (06/12/2026)

Prueba realizada con una cuenta creada por el registro público
(`pruebatenant01`, rol `USER`, sede Huancayo), más llamadas anónimas sin cookie:

| Prueba                                      | Resultado                                                                          |
| ------------------------------------------- | ---------------------------------------------------------------------------------- |
| `encomiendas.getAllEncomiendas` autenticado | 1 de 1 encomiendas pertenece a **otro** usuario                                    |
| `usuarios.getAllUsuarios` autenticado       | devuelve los 3 usuarios del sistema, sin importar la sede                          |
| `usuarios.getAllUsuarios` **anónimo**       | devolvía los mismos 3 usuarios, con DNI y teléfono; hoy responde `UNAUTHORIZED`    |
| `usuarios.getAllUsuarios` **anónimo**       | devolvía además el hash bcrypt de `password` (corregido: el campo ya no se expone) |
| `/pasajes` autenticado                      | carga y consulta `shared.getViajesByDate` sin filtrar por sede del usuario         |

Conclusión: **no existe aislamiento por tenant ni por sede**. La sesión ya es
obligatoria para los endpoints de negocio, pero cualquier cuenta autenticada
sigue leyendo los datos de todas las sedes y usuarios.

### Consecuencia

El aislamiento por tenant **no se puede resolver con cambios locales**: requiere
una migración de esquema y reescribir el acceso a datos. Por eso este documento
es un plan y no una implementación.

## 2. Modelo objetivo

```
Empresa (tenant)
  id, nombre, slug, estado, planId, createdAt
  └── Sede (empresaId)
  └── Usuario (empresaId, sedeId, rol)
        · rol OWNER  → administra su empresa
        · rol ADMIN  → administra su sede/empresa
        · rol USER   → opera en su sede
        · rol GUEST  → sólo lectura acotada
```

Agregar `empresaId` (no nulo, indexado) a **todo** modelo de negocio:
`Sede`, `Usuario`, `Viaje`, `Bus`, `Conductor`, `Ruta`, `Boleto`,
`Encomienda`. Las claves únicas que hoy son globales deben pasar a ser
compuestas por empresa:

| Actual                          | Objetivo                              |
| ------------------------------- | ------------------------------------- |
| `Usuario.username @unique`      | `@@unique([empresaId, username])`     |
| `Usuario.usuarioDni @unique`    | `@@unique([empresaId, usuarioDni])`   |
| `Bus.placa @unique`             | `@@unique([empresaId, placa])`        |
| `Boleto.codigo @unique`         | `@@unique([empresaId, codigo])`       |
| `Sede.serieBoleto/serieFactura` | siguen por sede, dentro de la empresa |

Los contadores de `Sede` (`contadorBoletos`, `contadorFacturas`) deben
incrementarse en una transacción con la empresa fijada, para no compartir
correlativos entre tenants.

## 3. Enforcement en el servidor (obligatorio)

1. **Contexto tRPC con tenant.** `getAppSession` devuelve además
   `empresaId`; `createTRPCContext` lo expone como `ctx.tenantId`.
2. **Procedimientos con alcance.** Sustituir `publicProcedure` por:
   - `tenantProcedure`: exige sesión y añade `where: { empresaId: ctx.tenantId }`.
   - `sedeProcedure`: además restringe a `sedeId` del usuario.
   - `publicProcedure` queda reservado a catálogos realmente públicos
     (rutas visibles, rastreo de encomiendas por código, landing).
3. **Helper de consulta.** Un `scopedPrisma(ctx)` que inyecte `empresaId` en
   cada `findMany/findFirst/update/delete/create` de modelos de negocio. Nunca
   aceptar `empresaId` desde el cliente.
4. **Validación de pertenencia** en toda mutación que reciba un `id` ajeno
   (boleto, viaje, encomienda): verificar `empresaId` antes de escribir.
5. **Rastreo público** (`/encomiendas/rastreo`): endpoint dedicado que devuelve
   sólo campos no sensibles y exige `codigoRastreo` + `serie`/`numero`.

## 4. Enforcement en la base de datos

- Supabase Auth: incluir `empresa_id` y `rol` como _custom claims_ (Auth Hook
  `custom_access_token_hook`) para que el JWT lo lleve.
- Activar **RLS** en todas las tablas de negocio con políticas
  `empresa_id = (auth.jwt() ->> 'empresa_id')::text`; el service role usado
  por tRPC sigue funcionando, pero RLS protege accesos directos a PostgREST.
- Índices: `@@index([empresaId])` en cada tabla y compuestos
  `([empresaId, fechaEnvio])`, `([empresaId, salida])` para los listados
  actuales.

## 5. Registro y onboarding

- `auth.signUp` deja de pedir una sede existente: crea `Empresa` + `Sede`
  principal + `Usuario` con `rol = OWNER` en una transacción, y falla completo
  (rollback + borrado del usuario de Supabase) si algo no se crea.
- El slug de la empresa se valida como único; el `username` sólo es único
  dentro de la empresa, pero como el login usa email sintético
  `username@auth.exaya.app`, el email debe pasar a
  `username@<slug>.auth.exaya.app` (o un `loginId` opaco) para evitar colisiones
  entre tenants. **Esto obliga a migrar los emails de Supabase Auth.**
- Invitaciones: `Invitacion (empresaId, email/username, rol, token, expira)` en
  lugar de crear usuarios desde administración.

## 6. Migración por fases

1. **Fase 0 — preparación.** Añadir `Empresa`, backfill con la empresa actual,
   `empresaId` nullable en todas las tablas + índices. Sin cambios de lectura.
2. **Fase 1 — doble escritura.** Escrituras nuevas setean `empresaId`; un job
   rellena históricos. Tests de conteo por empresa.
3. **Fase 2 — lectura con alcance.** Introducir `tenantProcedure` y migrar
   router por router (`usuarios`, `pasajes`, `encomiendas`, `viajes`,
   `administracion`, `contable`). Añadir tests de fuga entre dos empresas.
4. **Fase 3 — constraints.** `empresaId` NOT NULL, únicos compuestos, RLS y
   claims en el JWT.
5. **Fase 4 — onboarding.** Sign-up crea empresa, invitaciones y roles OWNER.

Cada fase es desplegable por separado; ninguna requiere downtime si se respeta
el orden nullable → backfill → NOT NULL.

## 7. Pruebas de aislamiento (criterio de aceptación)

- Dos empresas A y B con datos propios: un usuario de A nunca obtiene filas de
  B en ningún endpoint (listados, búsquedas, contadores, reportes).
- Mutaciones con IDs de otra empresa devuelven `NOT_FOUND`, no datos.
- Llamadas sin sesión a endpoints de negocio devuelven `UNAUTHORIZED`.
- Rastreo público sólo expone el envío consultado por su código.
- CI: suite con dos tenants sembrados que recorre todos los routers.

## 8. Trabajo estimado

| Área                                           | Alcance                          |
| ---------------------------------------------- | -------------------------------- |
| Esquema + migraciones                          | 1 migración grande, 3-4 pequeñas |
| tRPC (contexto, procedimientos, ~40 endpoints) | reescritura del acceso a datos   |
| Supabase Auth (claims, emails, RLS)            | configuración + migración        |
| UI (onboarding, empresa activa, roles)         | features nuevos                  |
| Tests de aislamiento                           | suite nueva                      |

Riesgo principal: el cambio de email sintético en Supabase Auth, que afecta a
todos los inicios de sesión existentes y debe coordinarse con una ventana de
mantenimiento.
