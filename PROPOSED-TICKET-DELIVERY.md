# Proposed: send the travel ticket by email (and WhatsApp) with Nightmail

**Status:** implemented (steps 1–6 and 8). Step 7 (adjunto PDF y webhook de
rebotes) sigue siendo fase 2. Companion to `PROPOSED-INVOICING.md`; same
conventions (`netlify/lib/<dominio>/`, `src/shared/api/<dominio>/`,
`features/<dominio>/`).

## What this covers

1. A **"Enviar por boletos/email"** action shown right after a ticket is generated,
   beside a WhatsApp action, both behind one `TicketDelivery` abstraction.
2. A server-only Nightmail integration (no API key in the client).
3. One delivery record per attempt, per channel, with provider message id and state.
4. Email content: HTML + plain-text fallback, and a recommendation on PDF.

## Facts checked against the Nightmail docs (they differ from the brief)

- `POST https://nightmail.dev/v1/emails/send`, `Authorization: Bearer <key>`,
  body `{ from, fromName?, to, subject, html, text, kind?, attachments? }`.
  **`202` means queued, not delivered**; the response carries `id`, `status`,
  `simulated` and per-recipient `warnings[]` (risky addresses: the send still queued).
- `Idempotency-Key` is an **optional header** (1–200 visible ASCII, no spaces), scoped
  to the API key *and the request path*, kept **≥30 days**. Same key + same body →
  the original result is replayed. Same key + **different body** → `409
  IDEMPOTENCY_CONFLICT`. In flight → `409 IDEMPOTENCY_IN_PROGRESS` with `Retry-After`.
  A request refused before queueing (`402`, `422`, `429`) **releases** the key, so a
  retry with the same key runs again. Already committed but response lost →
  `409 IDEMPOTENCY_OUTCOME_UNKNOWN`.
- Errors are `{ error: { code, message, requestId, field, retryable, resetAt, details } }`
  with real HTTP statuses (`401/402/403/404/409/413/422/429/5xx`), and `error.code` is
  a stable string such as `RECIPIENT_INELIGIBLE`, `BALANCE_EXHAUSTED`.
- Attachments: **`POST /v1/attachments`** (JSON `{ filename, contentType, disposition,
  contentId?, content }`, base64, ≤8 MiB decoded) **or `POST /v1/attachments/upload`**
  (raw body, name URI-encoded in `X-Nightmail-Filename`, type in `Content-Type`,
  ≤25 MiB). Both return `{ id }`, which goes into the email's `attachments: string[]`.
  (The brief's `/v1/attachments/upload` exists, but it is the *raw-bytes* variant.)
- Status: `GET /v1/emails/{id}` and `/v1/emails/{id}/events` need **Read** scope on the
  key (Send-only answers `403`). Webhooks are Standard-Webhooks signed and carry
  `data.emailId` (no recipient address), events `email.delivered | bounced | complained
  | rejected | delivery_delayed`.
- The **built-in domain** (`xxx-k7.nightmail.email`, no DNS) cannot be used here: it
  only delivers to verified workspace members, `10/day`, and **blocks attachments and
  custom headers** (`422 BUILTIN_DOMAIN_UNSUPPORTED`). A verified own domain is
  mandatory, and unverified domains expire after 72 h.
- Price: **5,000 sent free every month**, then $0.20/1,000 from prepaid credit
  (top-ups from $20). The free tier covers this MVP.

## What the repo already has, and what is missing

| Already there | Where |
| --- | --- |
| Session-checked, server-only integrations (Nubefact) | `netlify/lib/facturacion/`, branch in `netlify/functions/api.ts` |
| Tenant-scoped service-role queries with `tenant_id` filters | `netlify/lib/auth.ts`, `netlify/lib/facturacion/db.ts`, `netlify/lib/exportes/db.ts` |
| `db → services → queries → components` client layering, `apiAuth()` transport | `src/shared/api/*`, `src/shared/api/http.ts` |
| Ticket data + print layout, ticket modal, passenger list | `travel-ticket.tsx`, `ticket-details.tsx`, `registrar-pasaje-modal.tsx` |
| Server-side PDF stack (jsPDF) | `netlify/lib/exportes/pdf.ts` |
| CI (typecheck, format, lint) | `.github/workflows/ci.yml` |

**Missing (and the brief assumes it exists):** there is **no passenger email anywhere
today**. `boletos` has no `pasajero_email` column, `boletoSchema`
(`src/schemas/index.ts`) does not collect it, `registrar-pasaje-modal.tsx` does not ask
for it, and `fetchBoletoById` does not select it. Capturing it is step 1 below.

## Decisions

1. **One shared sender and one shared API key for the MVP** (option A).
   `NIGHTMAIL_API_KEY` lives in the Netlify environment; every tenant sends from
   `NIGHTMAIL_FROM` (e.g. `boletos@tickets.exaya.pe`, a subdomain of the app's own
   domain, so the root domain's mail is untouched) with **`fromName` = `empresas.nombre`
   and `Reply-To` = `NIGHTMAIL_REPLY_TO` when set**. Tenant data stays isolated where it
   is ours to enforce: every query filters `tenant_id`, every delivery row carries it.
   *Why not one domain/key per tenant:* a transport SME owning DNS records for DKIM/SPF
   is unrealistic in the MVP, key rotation multiplies by tenants, and Nightmail's
   reputation, suppression list and daily limits are **workspace-wide anyway** — a
   second key buys no real isolation. The upgrade path is one small change, mirroring
   facturación: `empresa_email` (tenant sender settings) + `empresa_email_secreto`
   (per-tenant key, no grants for `authenticated`) + one verified subdomain per tenant,
   with the channel reading credentials from the DB when present and falling back to
   env. Decision to confirm with Brayan; the code below assumes the fallback.
2. **HTML + plain text only in the MVP, no PDF attachment.** The printed ticket layout
   lives in a client-only component (`travel-ticket.tsx` + `react-to-print`); the server
   PDF stack renders *tables* (`manifiesto`, `boletos`) via jsPDF/autotable, so an
   individual ticket PDF means re-implementing that A4/A5 layout server-side. The email
   body already carries every fact the printed ticket shows (code, passenger, DNI,
   route, terminals, date/time, seat, amount, payment method, terms), it renders on
   every phone, and boarding still uses the agency's printed ticket. The seam for phase
   2 is one field: upload with `POST /v1/attachments` (base64, well under 8 MiB) and add
   `attachments: [id]`. A "ver mi boleto" link (a public read-only endpoint like the
   existing `/api/shared/viaje/:id`) is a cheaper alternative if the team wants
   something forwardable — out of scope here.
3. **Idempotency key = `boleto-<id>-<n>`**, `n = 1` for the first send. Automatic
   retries and repeated clicks reuse **the same `n`** (so no duplicate), while an
   explicit "Reenviar" (passenger lost the mail) uses `n + 1` — a literal `boleto-<id>`
   would make a resend within 30 days silently replay the first one. The **body must be
   a pure function of the ticket row** (no `new Date()`, no request timestamps),
   otherwise a retry hits `409 IDEMPOTENCY_CONFLICT`.
4. **No webhooks in the MVP.** `202` + the provider id is enough for "we sent it", which
   is what the seller needs at the counter. Bounce/complaint handling lands in phase 2
   (see below); it requires signature verification and a public endpoint, and hard
   bounces already auto-suppress the address workspace-wide.
5. **Both channels behind one interface**, server side, so the WhatsApp plan adds one
   file and one registry entry (below).
6. **Only `PAGADO` tickets are sendable** (same rule as the comprobante), and any user
   who sells may send — no `requireAdmin`.

## Data model (DDL applied in Supabase, then types regenerated)

```sql
-- 1. The passenger's email: captured with the sale, editable later.
alter table public.boletos
  add column pasajero_email text
  constraint boletos_pasajero_email_chk check (
    pasajero_email is null
    or pasajero_email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[a-z]{2,}$'
  );

-- 2. One row per delivery attempt, any channel (requirement 7).
create table public.entregas (
  id bigint generated always as identity primary key,
  tenant_id bigint not null default public.current_tenant_id()
    references public.empresas (id),
  boleto_id bigint not null references public.boletos (id) on delete cascade,
  canal text not null check (canal in ('EMAIL', 'WHATSAPP')),
  destinatario text not null,                  -- email or phone, as sent
  estado text not null default 'PENDIENTE'
    check (estado in ('PENDIENTE', 'ENVIADO', 'ENTREGADO', 'FALLIDO',
                      'REBOTADO', 'DESCONOCIDO')),
  proveedor text not null default 'NIGHTMAIL',
  proveedor_mensaje_id text,                   -- Nightmail email id
  idempotency_key text not null,               -- boleto-<id>-<n>
  intentos integer not null default 1,         -- kept for the future retry job
  error_codigo text,                           -- Nightmail error.code
  ultimo_error text,
  enviado_at timestamptz,
  entregado_at timestamptz,                    -- phase 2 (webhook)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index entregas_boleto_idx
  on public.entregas (tenant_id, boleto_id, canal, created_at desc);

-- One in-flight attempt per ticket and channel: a double click gets 409, not two sends.
create unique index entregas_pendiente_uidx
  on public.entregas (boleto_id, canal) where estado = 'PENDIENTE';
```

- `entregas`: RLS enabled with the same shape as the other tables
  (`tenant_id = public.current_tenant_id()`), **select-only** for `authenticated`;
  only the server (service role) inserts and updates. The client never needs to write
  it, and the ticket email field travels with the boleto, not with the delivery row.
- No trigger sends anything: the send is an explicit server call, so a sale never
  blocks on a provider and a failure is visible and retryable (same reasoning as the
  comprobante).
- `src/types/public.types.ts` must be regenerated (AGENTS "Generated types"): the
  client reads `boletos.pasajero_email` through `TablesInsert<"boletos">`. Note the
  generated file is already stale (`empresas` is absent from it), which is why the
  server modules — like `netlify/lib/facturacion/db.ts` — do not depend on the
  `Database` type.

## The `TicketDelivery` abstraction (server)

```ts
// netlify/lib/entregas/canales.ts
export type CanalEntrega = "EMAIL" | "WHATSAPP";

export type ResultadoEntrega = {
  estado: "ENVIADO" | "FALLIDO" | "DESCONOCIDO";
  proveedorMensajeId: string | null;
  errorCodigo: string | null;
  ultimoError: string | null;
};

export interface TicketDelivery {
  readonly canal: CanalEntrega;
  /** Whether the server has what it needs (API key, from address). */
  configurado(): boolean;
  /** One attempt: builds the content, talks to the provider, records the outcome. */
  enviar(input: {
    boleto: BoletoEntrega;      // ticket + viaje + ruta + empresa + sede
    destinatario: string;
    idempotencyKey: string;
    entregaId: number;          // the PENDIENTE row already inserted
  }): Promise<ResultadoEntrega>;
}

export const CANALES: Record<CanalEntrega, TicketDelivery> = {
  EMAIL: entregaEmail,
  // WHATSAPP: entregaWhatsapp,   ← the other plan, same interface
};
```

The router only knows `CANALES[canal]`. The UI asks `GET /api/entregas/canales` which
channels are configured and renders the buttons from that list, so the WhatsApp plan
adds nothing to the ticket modal beyond its own implementation file.

## Server files

Shared code stays out of `netlify/functions/`, where Netlify treats every file as a
function (same rule the facturación module follows).

| File | Responsibility |
| --- | --- |
| `netlify/lib/entregas/nightmail.ts` | pure: `enviar(credenciales, cuerpo, idempotencyKey)`, `subirAdjunto()` (phase 2), `NIGHTMAIL_BASE_URL`; `NightmailError` carrying `codigo`, `http`, `reintentable`, `retryAfter`; `AbortSignal.timeout(8000)` because the Netlify sync limit is 10 s |
| `netlify/lib/entregas/plantilla.ts` | pure: `cuerpoBoleto(boleto, empresa)` → `{ subject, html, text }`, `escaparHtml()`, `fechaLima()` (fixed `America/Lima`, never `toISOString()`) |
| `netlify/lib/entregas/db.ts` | `boletoDeTenant`, `empresaDeTenant`, `ultimaEntrega`, `crearEntrega`, `actualizarEntrega`, `entregasDeBoleto`, `siguienteClaveIdempotencia` — every query filtered by `tenant_id` |
| `netlify/lib/entregas/email.ts` | `entregaEmail: TicketDelivery` — build content, call Nightmail, write the row |
| `netlify/lib/entregas/canales.ts` | the interface and the registry |
| `netlify/lib/entregas/router.ts` | the endpoints, validation, `AppError` mapping |
| `netlify/lib/entregas/whatsapp.ts` | *later*, from the WhatsApp plan |
| `netlify/functions/api.ts` | one added branch: `if (segments[0] === "entregas") return entregas(request, segments.slice(1));` |

`netlify/**` is already ignored by ESLint and sits outside the `src` tsconfig.

### Endpoints

```
GET  /api/entregas/canales              # any user: which channels are configured
POST /api/entregas/boletos/:id/email    # send (idempotent); body { email?, reenviar? }
GET  /api/entregas/boletos/:id          # delivery history of the ticket (newest first)
```

Path shape and envelope match the rest of the API: session via
`Authorization: Bearer <access_token>` → `caller(request)` → `usuarios` → `perfil`,
service role for reads, `{ status: "success", response }` on success and
`{ code, message }` on failure (`netlify/lib/auth.ts`). `POST /api/entregas/boletos/
:id/email`:

1. Parse and validate `:id` (`Number.isInteger` and `> 0`, else `422 VALIDATION`).
2. `boletoDeTenant(id, perfil.tenant_id)` — `404 NOT_FOUND` if it is not the caller's
   tenant (never a 403, which would leak existence), `422` if `estado !== 'PAGADO'`.
3. Destination: `body.email` if present (trimmed, regex-checked, ≤254 chars), else
   `boleto.pasajero_email`, else `422 VALIDATION` "Falta el correo del pasajero". When
   the body brings one and the ticket has none, the endpoint **saves it** in the same
   call (service role) so the next send is prefilled.
4. `ultimaEntrega(boleto.id, "EMAIL")`: if `ENVIADO | ENTREGADO` and `!reenviar`,
   return it unchanged (`reenviado: false`) — no provider call at all. If `PENDIENTE`,
   return `409 CONFLICT` "Hay un envío en curso".
5. `siguienteClaveIdempotencia()` → `boleto-<id>-<n>` (`n` = previous successful sends
   + 1, so retries reuse `n` and only a deliberate resend bumps it).
6. `crearEntrega()` → row `PENDIENTE` **before** the provider call, so a crash leaves a
   visible row instead of a silent send.
7. `CANALES.EMAIL.enviar()` → Nightmail.
8. `actualizarEntrega()`: `ENVIADO` + `proveedor_mensaje_id` + `enviado_at`, or
   `FALLIDO` + `error_codigo` + `ultimo_error`, or `DESCONOCIDO`.
9. Return the row in snake_case; `services.ts` turns it into the message the UI shows.

### Error mapping

| Nightmail | Ours | UI |
| --- | --- | --- |
| `401` / `403` (bad key, missing scope) | `CONFLICT` | "El envío de correos no está configurado en el servidor." |
| `402 BALANCE_EXHAUSTED` | `CONFLICT` | "El proveedor de correos no tiene saldo." |
| `422 RECIPIENT_INELIGIBLE` (suppressed / invalid) | `VALIDATION` | "Ese correo no puede recibir envíos (rebotó o pidió no recibir)." |
| `422 BUILTIN_DOMAIN_*`, `409 OWN_DOMAIN_VERIFIED` | `CONFLICT` | configuration message, logged with `requestId` |
| `429` (+ `Retry-After`, `resetAt`) | `UNKNOWN` | "Se alcanzó el límite de envíos. Reintenta en N s." |
| `409 IDEMPOTENCY_IN_PROGRESS` | retry once after `Retry-After`, then `FALLIDO` | "Reintenta en un momento." |
| `409 IDEMPOTENCY_CONFLICT` | `UNKNOWN` | never auto-retry: the body changed between attempts (a bug on our side) |
| `409 IDEMPOTENCY_OUTCOME_UNKNOWN` | `DESCONOCIDO` | "No sabemos si salió; revísalo en el proveedor antes de reenviar." |
| `5xx`, `503 CONTENT_SCREEN_UNAVAILABLE`, timeout | `UNKNOWN`, row `FALLIDO` | "No se pudo conectar con el correo. Reintenta." |

`retryable: true` from Nightmail becomes "reintentar" in the message; nothing retries on
its own in the MVP — the seller taps "Reintentar" and the row is re-sent with the same
key. A background sweep (Netlify background function or a scheduled job) is phase 2.

### Email content

- `from`: `NIGHTMAIL_FROM` with `fromName: empresa.nombre`; `kind: "transactional"`.
  (`marketing` would add a footer and unsubscribe headers this is not.)
- `subject`: `Tu boleto <codigo> · <origen> → <destino> · <dd/mm hh:mm>`.
- `html`: inline-CSS table, no external images (they get blocked and cost reputation):
  empresa header (`empresas.nombre`; RUC/razón social/dirección from
  `empresa_facturacion` when the tenant has it), ticket code, passenger name + DNI,
  route with `rutas.terminal_origen/terminal_destino`, departure date and time in Lima
  wall clock, seat, amount and payment method, the same terms as `travel-ticket.tsx`,
  and the agency (`sedes.agencia`, `sedes.agencia_ubicacion`). **Every interpolated
  value is HTML-escaped** — Nightmail/SES do not escape.
- `text`: the same facts as plain lines (deliverability and accessibility fallback).
- Deterministic: built only from the ticket row, so the idempotent body stays identical
  across retries.

## Client files

Following `db → services → queries → components`:

| File | Change |
| --- | --- |
| `src/shared/api/entregas/types.ts` | `CanalEntrega`, `EntregaRow` (snake_case, as the API returns it), `EnviarBoletoInput` |
| `src/shared/api/entregas/db.ts` | `postEnviarBoleto()`, `fetchEntregasBoleto()`, `fetchCanales()` through `apiAuth()` |
| `src/shared/api/entregas/services.ts` | row → tag/color/message (`Enviado (en cola)`, `Falló`, `Sin confirmar`); `entregaAviso()` |
| `src/shared/api/entregas/queries.ts` | `useCanalesEntrega()`, `useEntregasBoleto(boletoId)`, `useEnviarBoleto()` (invalidates the delivery key **and** `qk.boletos.detail(id)`, since the email may have been saved) |
| `src/lib/supabase/keys.ts` | `entregas: { canales, porBoleto (boletoId) }` |
| `src/features/boletos/components/enviar-boleto.tsx` | the shared UI: `Space` with **"Enviar por email"** (and WhatsApp when listed by `useCanalesEntrega()`), status `Tag` of the last delivery, and a small `Modal`/`Input` asking for the email when the ticket has none |
| `src/features/boletos/components/enviar-boleto.module.css` | only if a layout class is needed (no custom colors; Ant Design tokens only) |
| `src/features/boletos/components/registrar-pasaje-modal.tsx` | mount `<EnviarBoleto boletoId email={...} />` in the `PAGADO` branch, next to **Imprimir** / **Anular** — that is "right after the ticket is generated"; also add the `pasajero_email` form field (optional, `type="email"`) |
| `src/features/boletos/components/ticket-details.tsx` | one `Descriptions.Item` for the passenger email (optional) |
| `src/schemas/index.ts` | `pasajero_email: z.string().trim().email().max(254).optional().or(z.literal(""))` |
| `src/shared/api/boletos/{types,db}.ts` | `pasajero_email` on `BoletoInput`; include it in the `fetchBoletoById` select (the ticket modal needs it) |
| `src/types/public.types.ts` | regenerate after the DDL |

Business rules stay out of the components: the endpoint decides status and the message
comes from `services.ts`; the component only renders the result and offers the retry.
Because a feature may not import another feature (ESLint rule), the delivery UI lives
inside `features/boletos` and `shared/api/entregas` stays in `shared`, which is legal.

If option B (per-tenant sender) is chosen, add `src/features/entregas/` with a
configuration form cloned from `features/facturacion/components/configuracion-form.tsx`
and a tab in `src/routes/_app/administracion.tsx` (same composition rule: the route
composes, the features do not import each other).

## Config and env vars

| Var | Where | Purpose |
| --- | --- | --- |
| `NIGHTMAIL_API_KEY` | Netlify env (all contexts, deploy previews included) | Send (+ Read for phase 2) key scoped to the sender domain. Never in the repo, never in a `VITE_*` name |
| `NIGHTMAIL_FROM` | Netlify env | `boletos@tickets.exaya.pe` — must be on the verified domain |
| `NIGHTMAIL_FROM_NAME` | optional | fallback display name when a tenant row is unavailable; normally `empresas.nombre` |
| `NIGHTMAIL_REPLY_TO` | optional | shared support address; empty = no Reply-To |
| `NIGHTMAIL_BASE_URL` | optional | defaults to `https://nightmail.dev` (test against a self-hosted instance) |
| `NIGHTMAIL_WEBHOOK_SECRET` | phase 2 | signing secret for the bounce endpoint |

`netlify.toml` needs no change: the value never appears in the bundle, so the
`SECRETS_SCAN_OMIT_KEYS` list stays as it is. Local dev has no `.env` in the repo, so
documented in the README section added in step 8.

## Steps

1. **Capture the email.** DDL for `boletos.pasajero_email`; regenerate
   `src/types/public.types.ts`; add the field to `boletoSchema`, `BoletoInput`,
   `insertBoleto`/`patchBoleto` usage, the `fetchBoletoById` select and the form in
   `registrar-pasaje-modal.tsx`. Ships alone and is useful without Nightmail.
2. **Schema + types.** Apply `entregas` (with RLS and the partial unique index),
   regenerate types.
3. **Nightmail client.** `nightmail.ts` + `plantilla.ts`, both pure and provider-agnostic
   about our DB. Verify by hand with `curl` against the sandbox addresses.
4. **Deliveries module.** `db.ts`, `canales.ts` (`TicketDelivery`), `email.ts`.
5. **Endpoints.** `router.ts` + the `entregas` branch in `netlify/functions/api.ts`;
   error mapping to `AppErrorCode`.
6. **Client API + UI.** `shared/api/entregas/*`, `qk` keys, `EnviarBoleto` in the ticket
   modal (with the email prompt for old tickets).
7. **Phase 2, only if it earns its keep.** Router: `POST /v1/attachments` with a
   server-rendered ticket PDF; webhook `POST /api/entregas/webhooks/nightmail` with
   signature verification moving rows to `ENTREGADO`/`REBOTADO`; a "Reintentar" sweep.
8. **Docs.** A short README section next to "Exportes", and the WhatsApp plan reuses
   steps 4–6 unchanged.

## How it gets checked

CI runs typecheck, format and lint only (`.github/workflows/ci.yml`); there is no test
runner and AGENTS §3 forbids running build/typecheck locally, so:

- **Pure functions** — `siguienteClaveIdempotencia`, the error mapping, the template and
  its escaping — are the only parts that deserve unit tests. `bun test` is built into
  Bun (no dependency to add) if the team wants a `test` script and a CI matrix entry;
  ask before adding one.
- **Provider path, with Nightmail's simulators** (`success@`, `bounce@`, `complaint@`,
  `oto@simulator.amazonses.com` — real SES, they count toward the daily limit): a
  success row, a `VALIDATION` with a readable message, a suppression after the bounce.
- **Idempotency:** the same button twice → one `ENVIADO` row, one email in Nightmail's
  log; a forced retry after a `429`/`5xx` reuses the key and does not duplicate; an
  explicit "Reenviar" adds `n + 1` and does deliver a second time.
- **Tenant isolation:** a session from tenant B on tenant A's `boleto` → `404`; the
  history endpoint returns only rows of the caller's tenant; `entregas` has no write
  grant for `authenticated`.
- **Roles:** `USER` can send; no session → `401`; expired token → `401`.
- **Edge cases:** `RESERVADO`/`ANULADO` ticket → `422`; no email anywhere → `422` and
  the prompt appears; invalid email → `422` without touching the provider; key unset in
  a deploy preview → `CONFLICT` "no está configurado", the row stays `FALLIDO`; two
  concurrent requests → one send, one `409`; provider id stored in every `ENVIADO` row.

## Manual setup checklist

1. **Workspace:** sign in at `nightmail.dev` (free: 5,000 sent/month; $0.20/1,000 after,
   prepaid, top-ups from $20 — nothing to pay for the MVP).
2. **Domain:** add `tickets.exaya.pe` (`POST /v1/domains {"name":"tickets.exaya.pe"}` or
   Domains → Add). Publish the records Nightmail returns: **MX/SPF TXT, DKIM CNAMEs and a
   DMARC TXT** (plus the optional MAIL FROM records). Keep the root domain's mail
   records untouched — that is why a subdomain is used. Verify until
   `GET /v1/domains/{id}` reports `sending: "verified"` (an unverified domain expires in
   72 h).
3. **API key:** API keys → create, **scoped to `tickets.exaya.pe`**, permissions
   **Send** (add **Read** for status/phase 2). Copy it once.
4. **Netlify env:** `NIGHTMAIL_API_KEY`, `NIGHTMAIL_FROM=boletos@tickets.exaya.pe`,
   optional `NIGHTMAIL_FROM_NAME`, `NIGHTMAIL_REPLY_TO`; redeploy so the function picks
   them up. Deploy previews need the same vars to be testable.
5. **Billing:** none within the free tier; if the first month shows >5,000 sends, top up
   (credit expires 12 months after purchase).
6. **Smoke test:** send one ticket to the workspace's own address, then to
   `success@simulator.amazonses.com`; confirm the row, the provider id, and that the
   HTML and the text part both read well on a phone.
7. **Phase 2 webhook:** Settings → Webhooks →
   `https://<site>/api/entregas/webhooks/nightmail`, events `email.delivered`,
   `email.bounced`, `email.complained`, `email.rejected`; store the signing secret in
   `NIGHTMAIL_WEBHOOK_SECRET`.
8. **Pre-launch sanity:** `POST /v1/emails/check` on a real draft (needs Read) to see the
   0–100 sendability score and its findings — it is advisory, not an admission decision.

## Risks and open questions

1. **Shared reputation.** One workspace, one domain, one suppression list for every
   tenant: one tenant's list of bad addresses can pause sending for all of them. The
   paywall is small (`<slug>.tickets.exaya.pe` per tenant, if Nightmail accepts
   subdomains of a verified domain), and only hard bounces/complaints matter —
   transactional volume keeps rates low. Decide whether the MVP ships shared.
2. **Sender ramp.** A new sender's first 500 messages wait for evaluation (about an
   hour), then sending ramps from ~1,000/h for 24 h. A busy Saturday morning after
   go-live could hit a limit (a `429`, retryable, and the ticket is still sold).
3. **Personal data.** Passenger email + DNI in an email body: Peru's Ley 29733 applies,
   the DNI is already printed on the ticket, and keeping the email transactional
   (no marketing) is not optional. Confirm with the team, and decide retention for
   `entregas` (rows can be pruned at N months; they carry an address).
4. **Free-text recipient.** A seller can type any address: the endpoint saves it to the
   ticket, so it is attributable, but a resend cap (e.g. 3 per ticket per 24 h) is worth
   adding if abuse shows up.
5. **Cancelled tickets.** An email already sent cannot be recalled; when a ticket is
   `ANULADO`, should a follow-up email go out (phase 2, with a different template), or
   is the agency's phone call enough?
6. **Per-tenant identity.** Option A (shared sender) or option B (`empresa_email` +
   `empresa_email_secreto`, one verified subdomain per tenant)? The plan assumes A; B is
   a table, a form and a lookup, not a rewrite.
7. **Sent before a domain is verified.** Tickets sold while DNS verification is pending
   just fail with a configuration error; nothing is queued, and the row shows why. No
   back-fill of historical tickets (the sales predate any email capture).
8. **Netlify 10 s.** One provider call fits comfortably; the phase-2 upload + send pair
   may not, which is why the PDF would be rendered and uploaded ahead of the send (or
   from a background function).
