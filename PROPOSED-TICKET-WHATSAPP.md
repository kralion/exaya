# Proposed: send the travel ticket by WhatsApp (Kapso)

**Status:** proposal only, nothing implemented. Companion to `PROPOSED-TICKET-DELIVERY.md`
(Nightmail email) and `PROPOSED-INVOICING.md`, and it follows the same conventions
(`netlify/lib/<dominio>/`, `src/shared/api/<dominio>/`, `features/<dominio>/`).

This plan **reuses** the email plan's abstraction, table, endpoints and client module,
and adds only: one channel implementation, one server-side ticket PDF, one webhook and
one column. It does not renumber or redesign anything the email plan already fixed.

## What this covers

1. A **"Enviar por WhatsApp"** action in the ticket modal, beside the email one, both
   behind the same `TicketDelivery` (`netlify/lib/entregas/canales.ts`).
2. Server-only Kapso integration: no API key, phone number id or webhook secret ever
   reaches the browser.
3. Passenger phone: capture in the sale form, validation and normalization to E.164
   (`+51`). **There is no phone anywhere today** — same gap as the email.
4. The message: Meta template `ticket_confirmacion` (`es`, document header) and how the
   ticket PDF is produced and handed to Kapso.
5. Multi-tenant: one shared number for the MVP, per-tenant rows already in place for the
   upgrade.
6. Delivery status by webhook (`sent` / `delivered` / `read` / `failed`), with signature
   verification and idempotent handling.
7. Failures, retry rules and fallback to email.
8. One `entregas` row per attempt (from the email plan), now storing the WhatsApp message
   id.
9. What the Kapso sandbox proves and what only a real connected number can.

## Facts checked against the Kapso docs (they differ from the brief)

- Send: `POST https://api.kapso.ai/meta/whatsapp/**v24.0**/{phone_number_id}/messages`
  with `X-API-Key` (a bearer token also works, which is what makes Cloud API code port
  unchanged). **The API version is part of the path.**
- Send response has **no `data` envelope**: `{ messaging_product, contacts, messages:
  [{ id: "wamid.…" }] }`. The id to store is `messages[0].id`. (Other Kapso Platform
  endpoints do wrap in `data`.)
- Errors are Meta's: `{ error: { message, type, code, error_subcode, fbtrace_id } }`.
  Kapso's own are `{ error: "Rate limit exceeded", message: "…" }`. Both shapes must be
  parsed.
- Message types: `text, image, video, audio, document, sticker, location, contacts,
  interactive, template, reaction`.
- Document header on a template: `HEADER` `format: DOCUMENT`, and at send time
  `header.parameters[0] = { type: "document", document: { id | link, filename } }`.
- Media: `POST …/v24.0/{phone_number_id}/media`, multipart (`messaging_product=whatsapp`,
  `file`) → `{ id }`. Documents up to 100 MB (pdf/doc/docx/ppt/pptx/xls/xlsx).
- **Sandbox:** text and interactive ✅, **templates ❌**, template sync ❌, one recipient
  ❌. It only answers the number that activated the session (6-character code, expires in
  15 minutes). So the sandbox cannot exercise the template or the PDF at all.
- Rate limit on Free: **100 requests/minute per API key** (fixed minute), with
  `X-RateLimit-Remaining` and `Retry-After` on the `429`. Meta's own WABA/tier limits sit
  on top.
- Free plan: 2,000 messages/month, **1 connected number** plus the sandbox number, a free
  pre-verified US number, $2 welcome credit. White-label onboarding and per-customer
  numbers ("platform mode", setup links) are the **Platform plan, $299/month**.
- Webhooks: `X-Webhook-Event`, `X-Webhook-Signature` (hex HMAC-SHA256 of the **raw**
  body, timing-safe compare), `X-Idempotency-Key`, `X-Webhook-Payload-Version: v2`.
  Retries at 10 s and 40 s, three attempts total; the endpoint must answer `200` in
  under 10 s.
- Status events `whatsapp.message.sent|delivered|read|failed` carry `message.id` (the
  wamid) and `message.kapso.statuses[]`, the raw Meta history including
  `errors[].code` on a failure.
- Meta bills template messages separately from Kapso. A template to Peru is not free.

## What the repo already has, and what is missing

| Already there | Where |
| --- | --- |
| The whole delivery skeleton (this plan plugs into it) | `PROPOSED-TICKET-DELIVERY.md`: `entregas` table, `canales.ts`, `router.ts`, `shared/api/entregas/*`, `EnviarBoleto` |
| Session-checked, tenant-scoped, server-only integrations | `netlify/lib/auth.ts`, `netlify/lib/facturacion/*` |
| Server-side PDF stack (jsPDF + autotable) | `netlify/lib/exportes/pdf.ts` |
| Ticket data, ticket modal, hardcoded print layout | `travel-ticket.tsx`, `ticket-details.tsx`, `registrar-pasaje-modal.tsx` |
| Lima wall-clock formatting and the tenant's billing identity | `plantilla.ts`, `empresaDeTenant` in the email plan |

**Missing:** `boletos` has no passenger phone (`pasajero_dni`, `pasajero_nombres`,
`pasajero_apellidos` only), `boletoSchema` does not collect one, `registrar-pasaje-modal.tsx`
does not ask for one, `fetchBoletoById` does not select one, and there is no server-rendered
ticket PDF — the ticket exists only as the client HTML in `travel-ticket.tsx`, printed with
`react-to-print`.

## Decisions

1. **One shared WhatsApp number and one project API key for the MVP** (option A, mirroring
   the email plan's option A). The Free plan includes exactly one connected number, and
   the per-tenant variant is the $299/month Platform plan — out of scope for an MVP that
   is supposed to cost nothing. The API key lives in `KAPSO_API_KEY`; the sender number in
   `KAPSO_PHONE_NUMBER_ID`.
   *Upgrade path, already in the schema:* `empresa_whatsapp.phone_number_id` per tenant,
   read before the env fallback. Switching to platform mode is data plus a lookup, not a
   rewrite — exactly the shape the email plan uses for `empresa_email`.
   *What stays ours to enforce:* every query filters `tenant_id`, credentials live in
   `empresa_whatsapp_secreto` with no grants for `authenticated`, and a ticket from
   another tenant is a `404`, never a `403`.
   *What one shared number costs:* Meta's quality rating, blocks and the 2,000
   messages/month are project-wide, so one careless tenant degrades everyone. Mitigated by
   `empresa_whatsapp.activo` per tenant, manual sending only in the MVP, and (later) a
   daily cap per tenant counted from `entregas`.
2. **The passenger sees the tenant's name inside the message, not the number's display
   name.** With a shared number the profile is ours, so `empresas.nombre` travels as a body
   variable. Non-negotiable for a multi-tenant ticket.
3. **Always a template, never a free-form message.** WhatsApp allows free text only within
   24 h of the passenger's last message; a ticket sold at the counter has no open window.
   Checking the window would mean reading conversations (`/platform/v1/conversations`) — a
   cost-saving optimisation, not a requirement, so it is out of the MVP.
4. **The PDF goes as uploaded media, not as a public link.** No bucket, no signed URL, no
   decision about how long a passenger's ticket stays downloadable by whoever has the URL,
   and nothing guessable that crosses tenants (see "How the file reaches WhatsApp").
5. **Idempotency key reuse:** the same `boleto-<id>-<n>` the email plan computes for
   `entregas.idempotency_key` also travels as `biz_opaque_callback_data` (Kapso echoes it
   in every webhook, up to 512 chars). It is our fallback reconciliation key when a wamid
   lookup misses.
6. **Read receipts do not get a new state.** `sent → ENVIADO`, `delivered → ENTREGADO`,
   `read → ENTREGADO`, `failed → FALLIDO`, no answer within the request → `DESCONOCIDO`.
   The email plan's `estado` check constraint stays untouched; a separate `LEIDO` state
   would mean widening it for a fact nobody acts on.
7. **Fallback to email is one click, not automatic, in the MVP.** With both channels in
   the same `EnviarBoleto` component, the failure message says why and the seller taps
   "Enviar por email". An automatic fallback hides the cause and can send twice; if the
   team wants it later, it is three lines in the WhatsApp implementation calling
   `CANALES.EMAIL.enviar()`.

## Data model (DDL applied in Supabase, then types regenerated)

The `entregas` table, its RLS and the in-flight unique index come from the email plan and
are **unchanged**. This plan adds:

```sql
-- 1. The passenger's phone, E.164 with the + and the country code. Optional: a sale at
-- the counter must never depend on the passenger giving it.
alter table public.boletos
  add column pasajero_telefono text
  constraint boletos_pasajero_telefono_chk check (
    pasajero_telefono is null
    or pasajero_telefono ~ '^\+51[0-9]{9}$'
  );

comment on column public.boletos.pasajero_telefono is
  'E.164 (+51XXXXXXXXX). Capturado en la venta o al enviar el boleto.';

-- 2. Per-tenant WhatsApp settings. Every row points at the same number in the MVP;
-- the number is a column so platform mode is a data change.
create table public.empresa_whatsapp (
  tenant_id bigint primary key references public.empresas (id) on delete cascade,
  activo boolean not null default false,
  phone_number_id text,                    -- null = usar KAPSO_PHONE_NUMBER_ID
  numero_remitente text,                   -- sólo para mostrar en la UI
  enviar_automaticamente boolean not null default false,
  plantilla text not null default 'ticket_confirmacion',
  idioma text not null default 'es',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Credentials, alone: RLS enabled with no policy, service role only.
-- `api_key` nullable: empty means "use KAPSO_API_KEY" (shared mode).
create table public.empresa_whatsapp_secreto (
  tenant_id bigint primary key references public.empresa_whatsapp (tenant_id) on delete cascade,
  api_key text,
  updated_at timestamptz not null default now()
);

-- 4. Webhook dedupe (X-Idempotency-Key). No grants at all.
create table public.entrega_eventos (
  id bigint generated always as identity primary key,
  idempotencia text not null unique,
  evento text not null,                    -- whatsapp.message.delivered…
  proveedor_mensaje_id text,
  entrega_id bigint references public.entregas (id) on delete set null,
  payload jsonb not null,
  recibido_at timestamptz not null default now()
);

-- 5. The webhook finds the delivery by wamid, so that column needs its own index.
create index entregas_wamid_idx on public.entregas (proveedor_mensaje_id);
```

- `empresa_whatsapp`: same RLS shape as the other tables (`tenant_id =
  public.current_tenant_id()`), select for `authenticated`, writes only by the service
  role. Optional read-only view `empresa_whatsapp_estado (tenant_id, activo,
  enviar_automaticamente, numero_remitente)` if the client needs it without an endpoint —
  the email plan's `GET /api/entregas/canales` may already be enough.
- `empresa_whatsapp_secreto` and `entrega_eventos`: RLS on, no policies.
- `src/types/public.types.ts` must be regenerated (AGENTS "Generated types"): the client
  writes `pasajero_telefono` through `TablesInsert<"boletos">`. The generated file is
  already stale (it predates `comprobantes` and `empresa_facturacion`), which is why the
  server modules do not depend on the `Database` type — regenerate **before** touching
  `boletos` or the field will not typecheck.
- No trigger sends anything: the send is an explicit server call, so a sale never blocks
  on Meta and a failure is visible and retryable, same as the comprobante.

## The WhatsApp channel

```ts
// netlify/lib/entregas/whatsapp.ts — registered as CANALES.WHATSAPP
export const entregaWhatsapp: TicketDelivery = {
  canal: "WHATSAPP",
  configurado: () => Boolean(apiKey() && phoneNumberId()),
  enviar: async ({ boleto, destinatario, idempotencyKey, entregaId }) => { … },
};
```

`configurado()` is what makes `GET /api/entregas/canales` list the channel, so the button
appears on its own — no extra UI wiring.

`enviar()` is three provider calls and one write:

1. **PDF:** `ticketPdf(boleto)` → `Uint8Array` (see below). Pure, no I/O.
2. **Media:** `POST …/{phone_number_id}/media` multipart → `{ id }`.
3. **Send:** `POST …/{phone_number_id}/messages` with the template, the document header
   parameter by `id` and the body parameters. If `KAPSO_MODO_TEXTO` is set (dev and
   sandbox only, see "How it gets checked"), it sends `type: text` instead and skips 1–2.
4. **Write:** `actualizarEntrega(entregaId, …)` with `ENVIADO` + `proveedor_mensaje_id`
   (the wamid) + `enviado_at`, or `FALLIDO`/`DESCONOCIDO` + `error_codigo` +
   `ultimo_error`.

The `PENDIENTE` row is inserted by the router before calling the channel, exactly as in the
email plan, so a crash leaves a visible row instead of a silent send. Each provider call
uses `AbortSignal.timeout(8000)` only on the send; the PDF render is local and the media
upload is bounded by the Netlify 10 s sync limit (see risks).

### Phone handling

One normalizer, used by the server (authoritative) and mirrored in the zod schema:

```
"987654321" | "51 987 654 321" | "+51987654321"  →  "+51987654321"
strip everything that is not a digit
if it starts with "51" and 11 digits remain → drop those two
if 9 digits remain and the first is "9"      → mobile → "+51" + those 9
anything else (8 digits, landline, leading 0) → invalid, 422 with the reason
```

Stored with the `+` (the CHECK enforces it); sent to WhatsApp **without** it
(`to: "51987654321"`). Ten digits, landlines and foreign numbers are rejected in the MVP:
the passengers are in Peru and a wrong-country send costs a message.

### How the file reaches WhatsApp

`netlify/lib/entregas/ticket-pdf.ts` renders an A5 single page with the same rules as
`netlify/lib/exportes/pdf.ts` (jspdf + autotable under esbuild, nothing outside WinAnsi —
no `→`): tenant name (`empresas.nombre`, RUC from `empresa_facturacion` when the tenant
has it), `codigo` (`serie-numero`), passenger + DNI, route and terminals, departure date
and time in Lima wall clock (reuse `fechaLima()` from `plantilla.ts`, never
`toISOString()`), seat, amount, payment method, agency, and "presenta este boleto al
abordar".

Then `POST …/{phone_number_id}/media` multipart and the media `id` goes into the template
header. Why not a public URL:

- No bucket, no signed URL, no lifetime decision for a document with a name and a DNI.
- Nothing guessable crossing tenants: the file never exists at a URL.
- ~50 KB against a 100 MB limit.

*Plan B, only when the email channel wants an attachment or a "ver mi boleto" link:* a
private Supabase Storage bucket plus a short-lived signed URL, and `document: { link }`.
The same link would then serve the email attachment — a shared win, but not this step.

## Message design

**Template `ticket_confirmacion`** — language `es` (Peru has no dependable code of its own
in Meta's list; `es` is accepted and the copy is neutral Spanish), category `UTILITY` (a
purchase in progress; promotional wording gets it rejected), header `DOCUMENT` (the PDF),
no buttons (a per-tenant URL button would force one template per tenant on a shared
number).

Body, positional parameters (works on any Meta version; named `{{pasajero}}` style is the
alternative if Meta accepts it at creation):

```
¡Hola {{1}}! Tu boleto {{2}} está listo.
Ruta: {{3}}
Salida: {{4}}
Asiento: {{5}}
Emitido por {{6}}
Presenta este archivo al momento de abordar.
```

| # | Source | Example | Fallback |
| --- | --- | --- | --- |
| 1 | `boletos.pasajero_nombres` | `JUAN` | `Pasajero` |
| 2 | `serie` + `numero` | `B001-000123` | — |
| 3 | `rutas.ciudad_origen` + `boletos.destino` | `Ayacucho - Lima` | `-` |
| 4 | `viajes.salida` (Lima) | `24/05/2026 21:30` | — |
| 5 | `boletos.asiento` | `14` | — |
| 6 | `empresas.nombre` | `Expreso Ayacucho` | `-` |

Meta rejects empty parameters, single-line parameters and > 1,024 chars: `armarParametros()`
collapses whitespace, trims, substitutes the fallback and truncates. The template's example
values are these same rows — they are mandatory for approval.

Request body it produces:

```json
{
  "messaging_product": "whatsapp",
  "to": "51987654321",
  "type": "template",
  "biz_opaque_callback_data": "boleto-4821-1",
  "template": {
    "name": "ticket_confirmacion",
    "language": { "code": "es" },
    "components": [
      {
        "type": "header",
        "parameters": [
          {
            "type": "document",
            "document": { "id": "4490709327384033", "filename": "boleto-B001-000123.pdf" }
          }
        ]
      },
      {
        "type": "body",
        "parameters": [
          { "type": "text", "text": "JUAN" },
          { "type": "text", "text": "B001-000123" },
          { "type": "text", "text": "Ayacucho - Lima" },
          { "type": "text", "text": "24/05/2026 21:30" },
          { "type": "text", "text": "14" },
          { "type": "text", "text": "Expreso Ayacucho" }
        ]
      }
    ]
  }
}
```

## Endpoints

Same router, same envelope, same session check:

```
GET  /api/entregas/canales                 # already in the email plan; lists WHATSAPP when configurado()
POST /api/entregas/boletos/:id/whatsapp    # send (idempotent); body { telefono?, reenviar? }
GET  /api/entregas/boletos/:id             # already in the email plan (history, any channel)
POST /api/entregas/webhooks/kapso          # public, no session, HMAC
```

`POST /api/entregas/boletos/:id/whatsapp`, step by step (the email route's steps 1–6 are
identical, so they are implemented once in the router with the channel as a parameter):

1. `:id` validated (`422` otherwise).
2. `boletoDeTenant(id, perfil.tenant_id)` — `404` outside the tenant, `422` if
   `estado !== 'PAGADO'`.
3. `empresa_whatsapp.activo` for that tenant, else `409 CONFLICT` "El envío por WhatsApp
   no está habilitado para esta empresa." If `configurado()` is false, `409` "El envío por
   WhatsApp no está configurado en el servidor."
4. Destination: `body.telefono` normalized, else `boleto.pasajero_telefono`, else
   `422 VALIDATION` "Falta el celular del pasajero". When the body brings one and the
   ticket has none, the endpoint **saves it** in the same call, so the next send is
   prefilled — the same rule the email endpoint uses.
5. `ultimaEntrega(boleto.id, "WHATSAPP")`: `ENVIADO | ENTREGADO` and `!reenviar` → return
   it unchanged, no provider call; `PENDIENTE` → `409 CONFLICT` "Hay un envío en curso"
   (the email plan's partial unique index already guarantees one in-flight row).
6. `siguienteClaveIdempotencia()` → `boleto-<id>-<n>`; `crearEntrega()` inserts the
   `PENDIENTE` row.
7. `CANALES.WHATSAPP.enviar(...)`.
8. Return the row in snake_case; `services.ts` turns it into the message and tag the UI
   shows.

Any user who sells may send (no `requireAdmin`), same as the comprobante and the email. A
configuration write, if it ever gets a form, is `ADMIN`/`OWNER`.

## Delivery status (webhook)

`POST /api/entregas/webhooks/kapso` — public, registered on the number in Kapso, subscribed
to `whatsapp.message.sent`, `whatsapp.message.delivered`, `whatsapp.message.read` and
`whatsapp.message.failed`.

1. **`const raw = await request.text()` first.** The HMAC is over the bytes Kapso signed;
   `JSON.stringify(await request.json())` does not reproduce them (key order, whitespace,
   unicode escaping).
2. Signature: `HMAC-SHA256(KAPSO_WEBHOOK_SECRET, raw)` in hex, compared with
   `X-Webhook-Signature` using `crypto.timingSafeEqual` from `node:crypto`, guarded on
   length (it throws on a mismatch). Missing header or bad signature → `401`. Different
   secret for sandbox and production.
3. **Idempotency:** insert `X-Idempotency-Key` into `entrega_eventos`; a duplicate hits the
   `unique` and the endpoint answers `200` doing nothing. Never dedupe on `message.id`:
   `delivered`, `read` and `failed` for one message share it.
4. Resolve the delivery by `message.id` → `entregas.proveedor_mensaje_id`. If it is not
   there yet (race with the insert), read once more; still missing → store the event with
   `entrega_id = null` and answer `200`. The event row plus `biz_opaque_callback_data` is
   the reconciliation path.
5. Apply the state **forward only**, from the last entry of `message.kapso.statuses[]`:
   `ENVIADO(1) < ENTREGADO(2)`, `FALLIDO(3)` terminal. A late `sent` never walks back a
   `delivered`. On failure, `error_codigo = statuses[last].errors[0].code` and
   `ultimo_error = errors[0].message`; `entregado_at` is the status timestamp.
6. Answer `200` fast: one read, one insert, one update. **No PDF rendering and no provider
   call in the webhook** — Kapso retries at 10 s and 40 s and gives up after three.
7. The tenant is **not** resolved from `phone_number_id` (in shared mode it is the same for
   every tenant): it comes from the matched delivery row. The payload's `phone_number_id`
   is logged for diagnosis only.
8. A `401` from a real Kapso delivery means the secret in Netlify and the one in the Kapso
   dashboard disagree — log it loudly, because the symptom is silent (statuses simply stop
   changing).

## Failures and fallback

| Situation | Detected by | Row / response | What happens |
| --- | --- | --- | --- |
| Invalid or non-mobile phone | normalizer | `422`, no provider call | Fix the number in the prompt |
| Tenant not enabled / server not configured | `empresa_whatsapp.activo`, `configurado()` | `409` | "El envío por WhatsApp no está disponible" |
| Not on WhatsApp | Meta `131026` (or a later `whatsapp.message.failed`) | `FALLIDO`, `NO_WHATSAPP` | Suggest verifying the number, offer **email** |
| 24 h window closed | Meta `131047` | Should not happen (always a template) | If it does: readable message + email |
| Template not approved / params mismatch | `132001`, `132000` | `FALLIDO`, not retryable | Ops alert: it is configuration, not the passenger |
| Test recipient not allowed | `131030` | `FALLIDO` | Configuration (Meta's allowed list) |
| Bad API key | `401` / `190` | `FALLIDO` | Ops alert; the key only lives in the environment |
| Kapso rate limit | `429` + `Retry-After` | `PENDIENTE` | One retry honouring `Retry-After` (≤ 5 s, fits the 10 s limit), then the seller's "Reintentar" |
| Timeout, 5xx, network | `AbortSignal.timeout(8000)` | `DESCONOCIDO` | "No sabemos si salió": check in Kapso before resending (a duplicate send costs a message) |
| Media rejected | 4xx from `/media` | `FALLIDO` | `error_codigo` with Meta's code; the PDF is the only fragile part |
| Double click | in-flight `PENDIENTE` row | `409` | Nothing is sent twice |

Rules: `FALLIDO` never retries on its own (a resend could duplicate); `PENDIENTE`/`DESCONOCIDO`
are retried by the seller with the same idempotency key; `intentos` (from the email plan) is
there for a future sweep.

**Fallback to email:** the failure message says why and the same `EnviarBoleto` component
already renders the email button (it is a `CANALES` entry). One click, one new row with
`canal = EMAIL`, and the passenger still gets the ticket. Automatic fallback stays out of
the MVP (decision 7). The fallback that never fails is still **Imprimir**, which the modal
already has.

## Files

Server — the shared module is the email plan's; this plan adds four files and touches two:

| File | Responsibility |
| --- | --- |
| `netlify/lib/entregas/whatsapp.ts` | `entregaWhatsapp: TicketDelivery`; `normalizarTelefono()`, `armarParametros()`, `subirPdf()`, `enviarPlantilla()`, `enviarTexto()`, and the Meta-code → `ResultadoEntrega` mapping |
| `netlify/lib/entregas/ticket-pdf.ts` | pure `ticketPdf(boleto)` → `Uint8Array`, jspdf, A5, WinAnsi-safe |
| `netlify/lib/entregas/webhook.ts` | raw-body HMAC verification, `X-Idempotency-Key` dedupe, forward-only state transition |
| `netlify/lib/entregas/kapso.ts` | pure provider client: `baseUrl()` (`KAPSO_API_BASE`, version in the path), `enviar(credenciales, cuerpo)`, `subirMedia()`, `KapsoError` carrying `http`, `codigo`, `reintentable`, `retryAfter`; parses both the Meta `{ error: {…} }` and the Kapso `{ error, message }` shapes |
| `netlify/lib/entregas/canales.ts` | one line: `WHATSAPP: entregaWhatsapp` in `CANALES` |
| `netlify/lib/entregas/db.ts` | add `configuracionWhatsapp`, `credencialesWhatsapp`, `entregaPorWamid`, `registrarEvento`, `eventoYaProcesado` next to the email plan's helpers |
| `netlify/functions/api.ts` | nothing new: the `entregas` branch from the email plan already routes here |

Client — the email plan's module already covers the buttons, the tag and the hooks:

| File | Change |
| --- | --- |
| `src/shared/api/entregas/db.ts` | `postEnviarWhatsapp(boletoId, { telefono, reenviar })` |
| `src/shared/api/entregas/queries.ts` | `useEnviarWhatsapp()` invalidating `qk.entregas.porBoleto(id)` and `qk.boletos.detail(id)` (the phone may have been saved) |
| `src/features/boletos/components/enviar-boleto.tsx` | already renders every configured channel from `useCanalesEntrega()`; only the phone prompt and its label are new (`Input` with `addonBefore={<PhoneOutlined />}`, the pattern from `conductor-form.tsx`) |
| `src/features/boletos/components/registrar-pasaje-modal.tsx` | the `pasajero_telefono` form field (optional, 9 digits, first digit 9) |
| `src/features/boletos/components/ticket-details.tsx` | one `Descriptions.Item` for the passenger phone |
| `src/schemas/index.ts` | `pasajero_telefono: z.string().regex(/^9\d{8}$/, "El celular debe tener 9 dígitos").optional().or(z.literal(""))` |
| `src/shared/api/boletos/{types,db}.ts` | `pasajero_telefono` on `BoletoInput`, in `BoletoDetalle` and in the `fetchBoletoById` select |
| `src/types/public.types.ts` | regenerate after the DDL |

`netlify/**` is ignored by ESLint but **is** inside the `tsconfig` that `typecheck` uses, so
the server files must compile.

## UI changes

Almost none, by construction: the buttons come from `GET /api/entregas/canales`.

```
[ Código: B001-000123 ]   [ Enviar por WhatsApp ] [ Enviar por email ] [ Imprimir ] [ Anular ]
Detalle del boleto (Descriptions, with the passenger phone)
Entrega: [Tag ENTREGADO  25/05 21:41]  [ Reintentar ]
```

- Ant Design defaults only (AGENTS §6): `Button type="primary"` for WhatsApp, `Tag` with
  the color `services.ts` decides, `Space` for the row. No custom colors or CSS.
- The phone field is optional in the sale form; it is required only to send. If the ticket
  has none, tapping the button opens a small `Modal` asking for it, and the value is sent
  in the body and persisted by the endpoint.
- The channel is shown only for `PAGADO` tickets, and only if `activo` +
  `configurado()` — which is what `useCanalesEntrega()` already answers.
- `enviar_automaticamente` exists in the table and ships `false`: in the MVP the send is the
  seller's action, as the requirement asks.
- `boletos-table.tsx` does not change (a "Entrega" column is a later nicety).

## Config and env vars

Netlify → Environment variables (never `VITE_*`, never in the repo):

| Var | Purpose |
| --- | --- |
| `KAPSO_API_KEY` | Project API key, sent as `X-API-Key`. Server only |
| `KAPSO_PHONE_NUMBER_ID` | The shared sender's WhatsApp Business Phone Number ID |
| `KAPSO_WEBHOOK_SECRET` | The `secret_key` Kapso generates for our webhook; different value in sandbox |
| `KAPSO_API_BASE` | Optional: `https://api.kapso.ai/meta/whatsapp/v24.0`, so a Meta version bump is a variable |
| `KAPSO_TEMPLATE_BOLETO` | Optional override of `ticket_confirmacion` |
| `KAPSO_MODO_TEXTO` | Dev/sandbox only: send plain text instead of template + PDF (the sandbox has no templates) |

`netlify.toml` needs no change: these are real secrets, they never appear in a bundle, and
the `SECRETS_SCAN_OMIT_KEYS` list stays as it is.

## Steps

The shared delivery module (email plan steps 2–6: `entregas` table, `canales.ts`, `router.ts`,
client API, `EnviarBoleto`) must land first; steps 2–6 below are the WhatsApp delta on top.

1. **Capture the phone.** DDL for `boletos.pasajero_telefono`, regenerate types, add it to
   `boletoSchema`, `BoletoInput`, `fetchBoletoById` and the sale form. Ships alone, useful
   without Kapso.
2. **Schema, settings and types.** `empresa_whatsapp`, `empresa_whatsapp_secreto`,
   `entrega_eventos`, the wamid index; seed `activo = true` for the pilot tenant.
3. **Kapso account and sandbox.** Project, API key, sandbox session, text send with `curl`.
   This is the step that proves the base URL, the header and both error shapes.
4. **Ticket PDF.** `ticket-pdf.ts` plus a temporary authenticated `GET
   /api/entregas/boletos/:id/pdf` (tenant-checked) to look at the file without WhatsApp.
   Easiest to review and most likely to be iterated on.
5. **Channel.** `kapso.ts`, `whatsapp.ts`, the `CANALES` entry and the `/whatsapp` route.
   Exercise it in the sandbox with `KAPSO_MODO_TEXTO=1`.
6. **Webhook.** `webhook.ts` plus the `/api/entregas/webhooks/kapso` route; verify with the
   dashboard's test webhook and then with a real sandbox send.
7. **Production.** Connect the number, submit the template for approval, register the
   production webhook, unset `KAPSO_MODO_TEXTO`, send one real ticket to a Peruvian phone.
8. **Harden.** Daily cap per tenant, a sweep for stale `PENDIENTE`/`DESCONOCIDO`,
   `enviar_automaticamente` once there is trust, and a README section next to "Exportes".

## How it gets checked

CI runs typecheck, format and lint only (`.github/workflows/ci.yml`); there is no test
runner, and AGENTS §3 forbids running build/typecheck locally.

What the sandbox **does** prove (text and interactive only):

- Base URL with the version segment, `X-API-Key`, response shape (`messages[0].id`) and
  both error shapes.
- Our whole path: session → tenant → `PAGADO` ticket → normalization → `entregas` row
  (`PENDIENTE` → `ENVIADO`, wamid stored) → `reenviar` and double-click behaviour.
- Webhook: valid and invalid signature (`401`), duplicate `X-Idempotency-Key`, forward-only
  `sent → delivered → read`, `failed` with its code, unknown wamid still answering `200`.
- Tenant isolation (`404` on another tenant's ticket), no session (`401`), `USER` may send.
- The text-mode path end to end, including the phone prompt for an old ticket.

What only a real connected number and an approved template prove:

- The template itself: approval (or rejection for tone), the `es` language, the six
  parameters, the `UTILITY` category and Meta's per-message fee.
- The `DOCUMENT` header with a real PDF, `/media` upload included, as seen on Android and
  iOS (some clients open PDFs inline, some download them).
- Real `sent` / `delivered` / `read` timings from a Peruvian phone.
- Numbers without WhatsApp (`131026`), the 24 h window, quality rating, tier limits, and
  whether a US pre-verified number still engages passengers in Peru.

Pure functions worth a unit test if the team ever adds a runner (Bun's is built in):
`normalizarTelefono`, `armarParametros`, the Meta-code mapping and the forward-only state
transition. Ask before adding a `test` script and a CI entry.

## Manual setup checklist

1. **Account:** create the Kapso project on the Free plan (2,000 messages/month, one
   connected number, sandbox included).
2. **Number:** keep the free pre-verified US number (or connect an owned one). Note its
   `phone_number_id` (`GET /platform/v1/phone-numbers` or the dashboard).
3. **API key:** Integrations → API keys → copy once into `KAPSO_API_KEY`.
4. **Sandbox:** WhatsApp → Sandbox → Add Test Number, then send the 6-character code from
   the test phone. That phone is the only valid `to` in sandbox.
5. **Template:** create `ticket_confirmacion`, `es`, `UTILITY`, `DOCUMENT` header, the body
   above with its six example values; submit for approval (minutes up to ~48 h). A
   rejection for promotional tone means rewriting the body, not the code.
6. **Webhook:** open the connected number → Manage Webhooks → URL
   `https://<site>/api/entregas/webhooks/kapso`, events
   `whatsapp.message.sent|delivered|read|failed`; copy the generated `secret_key` into
   `KAPSO_WEBHOOK_SECRET`.
7. **Netlify:** the five variables, redeploy (deploy previews need them too, or the channel
   simply will not be listed).
8. **Supabase:** apply the DDL, regenerate `src/types/public.types.ts`, seed
   `empresa_whatsapp` for the pilot tenant.
9. **Meta billing:** add a payment method / credit to the WABA — Kapso's free plan does not
   cover Meta's template fees.
10. **Smoke test:** one real ticket, sold in the pilot tenant, sent to a Peruvian phone;
    watch the row, the wamid, and the tag move to `ENTREGADO` on its own.

## Risks and open questions

1. **The sandbox cannot send templates or documents**, which is exactly what this feature
   is. The MVP's real path (Meta approval + PDF header) is unprovable until a number is
   connected: schedule that before promising a date.
2. **Shared reputation and shared quota.** One number for every tenant means one quality
   rating, one block list and one 2,000 messages/month. A tenant that sends junk degrades
   the rest. `activo` per tenant, manual sending and (later) a daily cap is the mitigation;
   the paid Platform plan ($299) is the real exit.
3. **A US number messaging Peru** may read as foreign and lower engagement; a Peruvian
   number means buying and verifying one, and the Free plan has no second slot.
4. **Meta's fee per template.** Utility templates to Peru are billed per message and are
   not inside Kapso's plan. Quantify it before a tenant sends thousands, and decide whether
   the tenant or we pay it (multi-tenant, so it must be one of the two, explicitly).
5. **The printed ticket hardcodes the company.** `travel-ticket.tsx` prints "Expreso
   Ayacucho" and RUC `20605475427` for every tenant. The PDF must use `empresas.nombre`
   (and `empresa_facturacion.ruc`); fixing the client HTML as well is debt to schedule, not
   optional forever.
6. **Stale generated types.** `src/types/public.types.ts` already predates
   `comprobantes`/`empresa_facturacion`; regenerate before touching `boletos` or
   `TablesInsert<"boletos">` rejects the new column.
7. **Netlify's 10 s sync limit.** Render + media upload + send is three steps (~2 s
   typical). If it ever fails, the fix is a background or Edge Function, not a longer
   timeout. Media upload can also be cached per boleto if a resend is expected.
8. **Consent and opt-out.** WhatsApp's policy requires opt-in; here it is the passenger
   giving the number at the counter. There is no opt-out handling in the MVP — decide
   whether the counter needs a spoken notice, and what the seller does when the passenger
   says no (print only).
9. **One phone column, two channels.** `pasajero_telefono` is used only by WhatsApp; the
   email plan adds `pasajero_email`. Confirm nobody wants a single "contact" field.
10. **Parcels.** `encomiendas` has no recipient phone either; the same `TicketDelivery`
    would serve it with a second template. Out of scope here, but the design allows it.

## Assumptions

- One shared number and one project API key for every tenant in the MVP, one template, with
  `empresas.nombre` as a body variable.
- The `entregas` table, `TicketDelivery`, the router, the client module and the UI component
  come from `PROPOSED-TICKET-DELIVERY.md` unchanged; this plan only adds a channel, a PDF,
  a webhook and a column.
- The PDF goes by media upload, never by public URL; no storage bucket in this step.
- Always a template, never free text: the passenger's 24 h window is not inspected.
- Sending is manual (`enviar_automaticamente = false`), by any user who sells the ticket.
- `boletos.pasajero_telefono` stores E.164 with the `+`; WhatsApp receives it without it.
- Statuses arrive only by webhook: no polling of Kapso's message list.
