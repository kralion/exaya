# Exaya

Complete Fullstack AI powered IT Solution for the intersate transportation industry. Built using T3 Stack

<img align="left" alt="light-mode"  src="/public/repo-cover-light.png">

<img align="left" alt="darl-mode"  src="/public/repo-cover-dark.png">

## Exportes (PDF / XLSX)

Los manifiestos, la lista de boletos de un viaje y el cierre del contador se
generan en el servidor (función Netlify `api`, rama `/api/exportes/*`) y se
descargan desde el navegador. Requieren sesión (`Authorization: Bearer …`) y
rol administrador (`ADMIN`/`OWNER`): `401` sin sesión válida, `403` sin rol,
`404` viaje fuera del tenant, `422` rango inválido o mayor a 62 días.

```
GET /api/exportes/viaje/:id/manifiesto.pdf
GET /api/exportes/viaje/:id/manifiesto.xlsx
GET /api/exportes/viaje/:id/boletos.pdf
GET /api/exportes/viaje/:id/boletos.xlsx
GET /api/exportes/periodo.pdf?desde=YYYY-MM-DD&hasta=YYYY-MM-DD
GET /api/exportes/periodo.xlsx?desde=YYYY-MM-DD&hasta=YYYY-MM-DD
```

- El periodo agrupa por **fecha de venta/registro** de cada documento
  (`boletos.fecha_registro`, `encomiendas.fecha_envio`, `gastos_viaje.fecha_gasto`).
- Las ventas cuentan solo `boletos.estado = 'PAGADO'`; las encomiendas
  anuladas se excluyen y las no pagadas se listan sin sumar.
- El desglose de IGV vive en `src/lib/contable/igv.ts` y lo comparten la
  pantalla `/contable` y los archivos.
- Código servidor: `netlify/lib/exportes/` (`db.ts` → `reporte.ts` →
  `pdf.ts` / `xlsx.ts`); cliente: `src/shared/api/exportes/`.

## Entregas (email del boleto)

El boleto se envía al pasajero desde el servidor (rama `/api/entregas/*` de la
función Netlify `api`), con **Nightmail** y su clave sólo en el entorno. Requiere
sesión, cualquier rol que venda puede enviar y sólo se envía un boleto `PAGADO`:
`401` sin sesión válida, `404` boleto de otra empresa, `422` boleto no pagado o
sin correo, `409` envío en curso.

```
GET  /api/entregas/canales              # canales configurados (botones de la UI)
POST /api/entregas/boletos/:id/email     # body { email?, reenviar? }
GET  /api/entregas/boletos/:id           # historial del boleto (más nuevo primero)
```

- El correo vive en `boletos.pasajero_email` y se captura al vender; si falta,
  el primer envío lo pide y lo guarda en el boleto.
- Cada intento es una fila de `entregas`: `PENDIENTE` antes de llamar al
  proveedor y luego `ENVIADO` (con el id del mensaje), `FALLIDO` o `DESCONOCIDO`.
  El `202` del proveedor significa **en cola**, no entregado: los rebotes y la
  entrega real son fase 2 (webhook), por eso la UI dice "Enviado (en cola)".
- Idempotencia: `Idempotency-Key = boleto-<id>-<n>`. Un reintento reusa la
  misma clave (no duplica el correo) y un "Reenviar" explícito usa `n + 1`.
- Variables del servidor: `NIGHTMAIL_API_KEY`, `NIGHTMAIL_FROM`
  (`boletos@tickets.exaya.pe`, sobre un dominio verificado) y, opcionales,
  `NIGHTMAIL_FROM_NAME`, `NIGHTMAIL_REPLY_TO` y `NIGHTMAIL_BASE_URL`.
- Código servidor: `netlify/lib/entregas/` (`nightmail.ts` + `plantilla.ts` →
  `db.ts` / `canales.ts` → `email.ts` → `router.ts`); cliente:
  `src/shared/api/entregas/`.


## Entregas (WhatsApp del boleto)

El mismo boleto se envía por **WhatsApp** con **Kapso** (API de Meta), desde la
misma rama `/api/entregas/*`. La plantilla `ticket_confirmacion` (`es`,
`UTILITY`) lleva el **PDF del boleto** en la cabecera `DOCUMENT`, subido como
media: el archivo nunca existe en una URL pública. Requiere sesión, cualquier rol
que venda puede enviar, la empresa debe tener `empresa_whatsapp.activo` y el
boleto debe estar `PAGADO`: `401` sin sesión válida, `404` boleto de otra
empresa, `422` boleto no pagado o sin celular, `409` envío en curso o canal no
habilitado.

```
POST /api/entregas/boletos/:id/whatsapp  # body { telefono?, reenviar? }
GET  /api/entregas/boletos/:id/pdf       # el PDF del boleto (revisión, temporal)
POST /api/entregas/webhooks/kapso         # estados de Meta (público, HMAC)
```

- El celular vive en `boletos.pasajero_telefono` como E.164 (`+51987654321`) y
  se captura al vender. El servidor acepta `987654321`, `51 987 654 321` y
  `+51987654321`; un fijo, 8 dígitos o un número de otro país es `422`.
- Siempre se manda una plantilla: el texto libre sólo vale dentro de las 24 h del
  último mensaje del pasajero y una venta en agencia no tiene esa ventana. El
  nombre de la empresa viaja como parámetro del cuerpo, porque el número es
  compartido y su perfil es nuestro.
- Idempotencia: la misma `boleto-<id>-<n>` del correo, que además viaja como
  `biz_opaque_callback_data`.
- Estados por `POST /api/entregas/webhooks/kapso` (firma `X-Webhook-Signature`
  sobre el cuerpo crudo, `X-Idempotency-Key` para no repetir el evento):
  `sent` → `ENVIADO`, `delivered` y `read` → `ENTREGADO`, `failed` → `FALLIDO`,
  siempre **hacia adelante**: un `sent` tardío no deshace un `delivered`.
- Variables del servidor: `KAPSO_API_KEY`, `KAPSO_PHONE_NUMBER_ID`,
  `KAPSO_WEBHOOK_SECRET` y, opcionales, `KAPSO_API_BASE` (con la versión de
  Meta en el path), `KAPSO_TEMPLATE_BOLETO` y `KAPSO_MODO_TEXTO` (dev y sandbox:
  manda texto sin plantilla ni PDF).
- Antes de producción: conectar el número, aprobar la plantilla, registrar el
  webhook y `activo = true` para la empresa piloto en `empresa_whatsapp`.
- Código servidor: `netlify/lib/entregas/` (`kapso.ts` + `ticket-pdf.ts` →
  `whatsapp.ts` → `canales.ts` / `db.ts` → `router.ts` / `webhook.ts`).
