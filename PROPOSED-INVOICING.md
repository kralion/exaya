# Proposed Electronic Invoicing (SUNAT) via an OSE/PSE

**Status:** Per-tenant configuration and the emission on sale are implemented
(server endpoints + the `Facturación electrónica` tab under `/administracion`).
Cancellation (baja) and the printed ticket still follow the steps below.

## What this covers

1. Which provider to contract (OSE/PSE), with the numbers.
2. Per-tenant billing configuration (credentials, RUC, series) — the app is multi-tenant.
3. Automatic emission of the boleta/factura when a travel ticket is sold, and the CDR coming back from SUNAT.
4. Cancellation (baja) and the printed ticket.

## Provider: Nubefact

**Recommendation: Nubefact.** Facts as published today ([integracion](https://www.nubefact.com/integracion), [precios](https://www.nubefact.com/precios), [manual JSON v1](https://docs.google.com/document/d/1QWWSILBbjd4MDkJl7vCkL2RZvkPh0IC7Wa67BvoYIhA/mobilebasic)):

- One REST endpoint for every operation: `POST https://api.nubefact.com/api/v1/<RUTA>`, header `Authorization: <TOKEN>` (no `Bearer`) and `Content-Type: application/json`. The operation is the `operacion` field: `generar_comprobante`, `consultar_comprobante`, `generar_anulacion`, `consultar_anulacion`. Nothing to integrate beyond `fetch`.
- It returns the CDR in the same response: `aceptada_por_sunat`, `sunat_responsecode`, `sunat_description`, `enlace`, `enlace_del_pdf/xml/cdr`, `codigo_hash`, `cadena_para_codigo_qr`. No SUNAT SOAP client, no XML, no certificate handling on our side.
- It generates and sends the **daily summary of boletas itself**, so no resumen diario endpoint is needed.
- Price: **S/ 70/month (IGV included) or S/ 700/year**, one plan, **digital certificate included**, up to **500 documents/month**, unlimited establishments and users. Extra documents are quoted. A reseller (sub-accounts for our tenants) price is only by quote.
- Errors come as `{ errors, codigo }` with 10 auth/token, 11 wrong route, 12 bad content-type, 20 malformed file, 21 cannot complete, 22 outside the deadline, 23 already exists, 24 does not exist, 40 internal, 50/51 suspended account. That maps 1:1 onto our `AppErrorCode`.

**Why not the others, for this stack (Vite + React + Supabase, no PHP, no ORM):**

- **Greenter** is a PHP library: it needs a runtime the project does not have, plus our own certificate, our own SOAP client against SUNAT, our own CDR storage and our own resumen diario. Free, but the maintenance is ours.
- **Efact** is a REST API too, but its public documentation is thinner than Nubefact's JSON manual, and the trial/pricing story is less explicit.

### Multi-tenant consequence (one decision only the team can take)

- **A — each tenant contracts its own Nubefact account.** The app stores `RUTA` + `TOKEN` per `empresas` row; the tenant pays S/ 70. Zero cost and zero fiscal responsibility for us. **Recommended for the first release**, and it is also what the code below assumes.
- **B — we become a Nubefact reseller** (subdomain `xxxx.pse.pe`, one sub-account per tenant, we invoice the tenants). One contract, price by quote, and we become responsible for every tenant's documents.

Neither changes the integration code: it is the same `POST` to a different `RUTA`. Start with A and revisit when the number of tenants makes B cheaper.

One account per **empresa** is enough: Nubefact limits neither establishments nor users, and our series are already per sede (`sedes.serie_boleto`, `sedes.serie_factura`, `B001…B004` / `F001…F004`) — exactly the 4-character B/F series SUNAT requires.

## What already exists (and must not be duplicated)

| Already there | Where |
| --- | --- |
| Tenant id per row and `current_tenant_id()` default | every table, `usuarios`, `boletos`, `empresas` |
| Series per establishment | `sedes.serie_boleto`, `sedes.serie_factura` |
| Correlatives per `(tenant, sede, serie)` | `comprobante_secuencia` + RPC `siguiente_numero_comprobante` |
| The ticket already gets `serie` + `numero` when inserted | the identity/trigger described in `shared/api/boletos/db.ts` |
| Money is an integer, IGV-inclusive | `boletos.precio`, `encomiendas.precio` |
| Parcels already carry `ruc`, `razon_social`, `factura` | `encomiendas` |

So **no new numbering**: the receipt number SUNAT sees is `boletos.serie` + `boletos.numero`, already assigned by the DB. The new invoice tables only mirror it and store the CDR.

## Data model (DDL to apply in Supabase)

DDL is not kept in this repository: `src/types/public.types.ts` is generated from the live schema, so this SQL goes through the Supabase project and the types are regenerated afterwards (AGENTS "Generated types").

```sql
-- Per-tenant billing settings. Readable/writable by ADMIN/OWNER of the tenant.
create table public.empresa_facturacion (
  tenant_id bigint primary key references public.empresas (id) on delete cascade,
  proveedor text not null default 'NUBEFACT',
  entorno text not null default 'PRODUCCION',   -- PRUEBA | PRODUCCION
  ruc varchar(11) not null,
  razon_social text not null,
  nombre_comercial text,
  direccion text not null,
  ubigeo varchar(6) not null,                  -- 6 dígitos, SUNAT
  emitir_automaticamente boolean not null default true,
  activo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Credentials live alone, with no grants for `anon`/`authenticated`:
-- only the service role (the server function) reads them.
create table public.empresa_facturacion_secreto (
  tenant_id bigint primary key references public.empresa_facturacion (tenant_id) on delete cascade,
  ruta_api text not null,                      -- https://api.nubefact.com/api/v1/<RUTA>
  token_api text not null,
  updated_at timestamptz not null default now()
);

-- One row per document sent to SUNAT: the CDR and the retry state.
create table public.comprobantes (
  id bigint generated always as identity primary key,
  tenant_id bigint not null default public.current_tenant_id()
    references public.empresas (id),
  sede_id bigint not null references public.sedes (id),
  boleto_id bigint unique references public.boletos (id),   -- encomienda_id later
  tipo text not null,                          -- BOLETA | FACTURA
  serie varchar(4) not null,
  numero bigint not null,
  cliente_tipo_doc text not null,              -- 1 DNI | 6 RUC | - varios
  cliente_num_doc text not null,
  cliente_denominacion text not null,
  total numeric(12,2) not null,
  estado text not null default 'PENDIENTE',     -- PENDIENTE | ACEPTADO | OBSERVADO | RECHAZADO | ANULADO
  codigo_unico text not null,                  -- boleto-<id>, idempotencia en Nubefact
  sunat_responsecode text,
  sunat_description text,
  enlace text, enlace_pdf text, enlace_xml text, enlace_cdr text,
  cadena_qr text,
  codigo_hash text,
  intentos integer not null default 0,
  ultimo_error text,
  sunat_ticket text,                           -- baja: número de ticket de SUNAT
  emitido_at timestamptz,
  created_at timestamptz not null default now(),
  unique (tenant_id, tipo, serie, numero),
  unique (tenant_id, codigo_unico)
);
```

- `empresa_facturacion` gets the same RLS shape as the other tables (`tenant_id = public.current_tenant_id()`); `empresa_facturacion_secreto` gets RLS enabled with **no policy** (service role only) plus a `select`-only view `empresa_facturacion_estado` exposing `token_configurado` (a boolean), so the form can say "token guardado" without ever reading it.
- `comprobantes`: read-only for `authenticated` through RLS; only the server writes it.
- No trigger emits anything. Emission is an explicit server call (below), so a sale never blocks on SUNAT and a failure is visible and retryable.

## Emission flow

**Server only**, next to the other endpoints that talk to token services: a new `facturacion` branch in the existing Netlify function (`netlify/functions/api.ts`, `config.path = "/api/*"`), reusing `netlify/lib/supabase.ts` + `netlify/lib/auth.ts` — the same session check the exportes branch uses (`Authorization: Bearer <access_token>` → `auth.getUser` → `usuarios`, service role, every query filtered by `tenant_id`). A Supabase Edge Function is the fallback if the Netlify 10 s synchronous limit becomes a problem.

```
GET  /api/facturacion/configuracion          # any user of the tenant: settings + token_configurado, never the token
PUT  /api/facturacion/configuracion          # ADMIN/OWNER: RUC/ubigeo/entorno; empty ruta+token keep the saved ones
POST /api/facturacion/boletos/:id            # idempotent: emits, or returns the document already emitted
POST /api/facturacion/comprobantes/:id/anular # pending (step 5)
```

`POST /api/facturacion/boletos/:id`:

1. Caller → profile; the boleto must belong to the caller's tenant and be `PAGADO` (`404` if it is outside the tenant, `422` if it is not paid).
2. `empresa_facturacion` must be `activo` (`409` "Empresa sin facturación configurada") and `empresa_facturacion_secreto` present.
3. If `comprobantes` already has `estado = 'ACEPTADO'` for that boleto → return it, no second document.
4. Build the JSON (below), `POST` it to `ruta_api` with `Authorization: <token>`.
5. Write the response into `comprobantes` (`ACEPTADO` when `aceptada_por_sunat`, `OBSERVADO`/`RECHAZADO` with `sunat_description` or `ultimo_error`), `intentos + 1`.
6. Return the `comprobantes` row in snake_case, like the other endpoints; `services.ts` turns it into the message.

**Nubefact code 23 ("el documento ya existe")** means a previous attempt reached SUNAT but we lost the response: answer it with `consultar_comprobante` for the same serie/numero and store that result, never emit again.

**JSON body built from the boleto:**

- `operacion: "generar_comprobante"`, `tipo_de_comprobante: 2` (boleta) or `1` (factura, only with a client RUC), `serie`/`numero` from `boletos`, `sunat_transaction: 1`.
- `cliente_tipo_de_documento: "1"` (DNI) / `"6"` (RUC) / `"-"` (varios, boletas under S/ 700); `cliente_numero_de_documento`, `cliente_denominacion` = `"APELLIDOS NOMBRES"`.
- `fecha_de_emision: DD-MM-AAAA` from `boletos.fecha_registro` — wall clock, never UTC (`src/lib/supabase/dates.ts`). Nubefact wants today's date and rejects documents outside the deadline with code 22, so the sale date is the only defensible choice.
- `moneda: 1`, `enviar_automaticamente_a_la_sunat: true`, `enviar_automaticamente_al_cliente: false` (no e-mail is captured today), `formato_de_pdf: "A5"`, `codigo_unico: "boleto-<id>"`.
- One `items[]` line: `unidad_de_medida: "ZZ"` (service), `descripcion` = `"Transporte de pasajeros <origen> - <destino>, asiento <n>, <placa>"` (≤ 250), `cantidad: 1`, `valor_unitario` without IGV, `precio_unitario` with IGV, `subtotal`, `tipo_de_igv`, `igv`, `total`, `anticipo_regularizacion: false`.

**Tax treatment — needs the accountant's word.** Today's ticket (`travel-ticket.tsx`) prints `OP.NO Gravada` and `IGV 0.00`, i.e. passenger transport is being sold as **exonerated**: `tipo_de_igv: 8`, `total_exonerada = total`, `porcentaje_de_igv: 0`, `total_gravada: 0`. Parcels (cargo) are a different service and are quoted with 18% (`tipo_de_igv: 1`). `src/lib/contable/igv.ts` (which `/contable` and the exportes share) assumes 18% on every ticket, which would make the printed ticket and the CPE disagree — this must be settled before the first real emission.

**Where the app triggers it:** `registrar-pasaje-modal.tsx` awaits `useCreateBoleto()`, which now returns the new id. In its `onSuccess`, when the operation was a sale (`PAGADO`) and the tenant config is `activo` + `emitir_automaticamente`, it fires `useEmitirComprobante()` without awaiting: the sale is already saved, so a provider outage only shows a warning and the comprobante is kept as `PENDIENTE`. Pending: `boletos-table.tsx` still needs the comprobante state as a tag, the "Reintentar emisión" action for `PENDIENTE`/`RECHAZADO`, and the links to PDF/XML/CDR.

**Validation before the real thing (pending):** a "Probar conexión" button in the config form would send `consultar_comprobante` for a non-existent serie/numero and expect code 24 — that proves `RUTA`+`TOKEN` without emitting a document. Today the form only saves and reports `token_configurado`.

**Cancellation:** `useAnularBoleto()` sets `estado = 'ANULADO'` locally; it must also call `POST /api/facturacion/comprobantes/:id/anular` → `generar_anulacion` (+ `motivo`), which answers with `sunat_ticket_numero`, then poll `consultar_anulacion` until accepted and store the result. A note of credit (tipo 3) is out of scope: a refunded ticket is cancelled, not credited. Both operations share the same endpoint and token.

## Files

**Server** — shared code stays out of `netlify/functions/`, where Netlify treats every file as a function:

| File | Responsibility |
| --- | --- |
| `netlify/lib/supabase.ts`, `netlify/lib/auth.ts` | `serviceClient()`, `caller(request)` / `requireAdmin(request)` → profile, the same check as `supabase/functions/admin` |
| `netlify/lib/facturacion/nubefact.ts` | pure: `cuerpoComprobante()`, `cuerpoConsulta()`, `cuerpoAnulacion()`, `enviar()` with the 10…51 error mapping and `NubefactError.reintentable` |
| `netlify/lib/facturacion/db.ts` | `ajustesDeEmpresa`, `credencialesDeEmpresa`, `guardarAjustes`, `guardarCredenciales`, `boletoDeTenant`, `comprobanteDeBoleto`, `guardarComprobante` |
| `netlify/lib/facturacion/router.ts` | the endpoints, the emission flow and the `{ code, message }` mapping |
| `netlify/functions/api.ts` | the `facturacion` branch only; segment parsing and error mapping stay as they are |

`netlify/**` is excluded from ESLint, like `netlify/functions/**` was: that code runs outside Vite and outside the `src` tsconfig.

**Shared between app and server**

- `src/shared/api/http.ts` — `apiAuth<T>(method, path, body)`: the session JWT in `Authorization`, same handling and `AppError` mapping as `apiAdmin`. The credentials of the provider never travel through here.
- `src/lib/contable/igv.ts` (already in the repo) — `splitIgv(total)` / exoneration helper, imported by the ticket, the CPE body and `/contable`.

**Feature code**, following `db → services → queries → components`:

- `src/shared/api/facturacion/{types.ts,db.ts,services.ts,queries.ts}` — types, the endpoint calls, the snake_case→camelCase shaping with the message, `useConfiguracionFacturacion()`, `useGuardarConfiguracionFacturacion()` and `useEmitirComprobante()`.
- `src/features/facturacion/{index.tsx,components/configuracion-form.tsx}` — the tenant settings form (RUC, razón social, nombre comercial, dirección, ubigeo, entorno, ruta, token, activo, emisión automática).
- `src/routes/_app/administracion.tsx` — two tabs: `Operación` (`BusConductor`) and `Facturación electrónica` (`Facturacion`). The composition lives in the route because a feature may not import another feature; a tab inside `bus-conductor/index.tsx` would break that rule, and a menu item would need a new route (`routeTree.gen.ts` is generated).
- `src/features/boletos/components/registrar-pasaje-modal.tsx` — the emission after the sale, gated by the tenant config and non-blocking.
- `src/shared/api/boletos/queries.ts` — `useCreateBoleto()` returns the new id along with its message.
- Pending: `travel-ticket.tsx` (real RUC/serie-numero/hash, `antd` `QRCode` from `cadena_para_codigo_qr`, PDF/XML/CDR links), `boletos-table.tsx` (state tag + retry), and the `programacion/comprobantes` tables (an `Estado` column).

## Steps

1. **Commercial + schema.** Open the Nubefact account(s) (demo is free), apply the DDL above, regenerate `src/types/public.types.ts`. Done on the Supabase side; this module never touches the `Database` type, so regenerating does not break it.
2. **Configuration module.** Done: secret table, `GET`/`PUT /api/facturacion/configuracion` and the `Facturación electrónica` tab. "Probar conexión" is pending.
3. **Emission on sale.** Done: `nubefact.ts` + `POST /api/facturacion/boletos/:id`, called after `useCreateBoleto()`; idempotency from `codigo_unico` and `comprobantes.boleto_id`, with code 23 reconciled through `consultar_comprobante`. State tag and retry in the ticket table are pending.
4. **Printed ticket.** Real RUC/razón social/serie-numero/hash and the QR; PDF/XML/CDR links; state after an offer (`OBSERVADO` keeps the printed value).
5. **Cancellation.** `generar_anulacion` + poll `consultar_anulacion`, tied to `useAnularBoleto()`.
6. **Harden.** Roles (`ADMIN`/`OWNER` for the config, any seller may emit), timeout and retry policy, a `PENDIENTE`/`RECHAZADO` sweep for documents nobody retried, and a short section in `AGENTS.md`/`README`.

## How it gets checked

- CI runs typecheck, format and lint on push (`.github/workflows/ci.yml`); dev/build/typecheck are not run locally (AGENTS §3).
- With a Nubefact demo account: save the config in the tab, emit one boleta from a sale, expect `aceptada_por_sunat: true` and `sunat_responsecode: "0"`, and open `enlace_del_pdf`. A factura waits on the RUC fields on `boletos` (see assumptions). Cancellation is pending (step 5).
- Idempotency: calling the endpoint twice for the same boleto must leave one document (answer served from `comprobantes`, or Nubefact code 23 reconciled with `consultar_comprobante`).
- Tenant isolation: a token from tenant B cannot read or emit tenant A's config or documents; a wrong token gives `RECHAZADO` with Nubefact code 10 and a readable message.
- Edge cases: sale with no billing config (sale succeeds, comprobante stays `PENDIENTE`), inactive config, `ANULADO` boleto, role `USER` (`403` missing/expired token `401`), `/api/facturacion/configuracion` from a non-ADMIN (`403`), token never present in any client response (`GET`), sale close to midnight (`fecha_de_emision` must be the sale date, in Lima time), Nubefact down (timeout → `PENDIENTE` + retry, no duplicate).

## Assumptions

- The receipt is a **boleta** by default (the passenger gives a DNI); a **factura** needs a RUC, which `boletos` does not carry today — add `cliente_tipo_doc`, `cliente_num_doc` and `cliente_denominacion` to `boletos` (or emit facturas for parcels only, which already have `ruc`/`razon_social`).
- Prices stay integers in PEN and IGV-inclusive; the exchange rate never applies (`moneda: 1`).
- One Nubefact account per `empresas` row, with all sedes sharing it through their own series.
- Emission happens once per ticket, at sale time, from the app; old tickets are not back-filled (a batch back-fill would be a separate job and needs SUNAT's deadline checked).

## Decisions for the team

1. **Who pays Nubefact:** each tenant its own account (S/ 70, recommended) or a reseller contract we invoice.
2. **IGV on passenger transport:** exonerated (what the ticket prints today) or 18%? Parcels: 18%? One rule per document type in `empresa_facturacion`.
3. **Factura for tickets:** add client RUC fields to `boletos`, or facturas only for parcels in this iteration.
4. **Refunds:** SUNAT baja (the ticket path) only, or do we need notes of credit (tipo 3)?
5. **Back-dated tickets:** what to do with tickets sold before go-live, and with a sale that fails to emit for more than SUNAT's 3-day window (code 22) — retry and accept an observation, or skip.
6. **Who sees the config:** `ADMIN`/`OWNER` only (assumed), or also a future `CONTADOR` role.
