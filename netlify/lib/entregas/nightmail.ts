/**
 * Nightmail: envío de correo por su API HTTP.
 *
 * `POST https://nightmail.dev/v1/emails/send` con `Authorization: Bearer <KEY>`
 * y `Content-Type: application/json`. **`202` significa en cola, no entregado**:
 * la respuesta trae `id`, `status`, `simulated` y los destinatarios riesgosos en
 * `warnings[]` (el correo salió igual).
 *
 * Los rechazos llegan con su status HTTP real y
 * `{ error: { code, message, requestId, retryable, resetAt } }`.
 *
 * `Idempotency-Key` es opcional (1–200 caracteres ASCII visibles, sin espacios),
 * vive 30 días y está atada a la clave y al path: la misma clave con el mismo
 * body devuelve el resultado original, con otro body da `409
 * IDEMPOTENCY_CONFLICT`. Por eso el body se arma sólo con la fila del boleto.
 *
 * Docs: https://nightmail.dev/docs/api/sendEmail
 */
export type Credenciales = {
  apiKey: string;
  /** Remitente verificado; su dominio decide la región. */
  from: string;
  /** Respaldo del nombre visible cuando la empresa no se pudo leer. */
  replyTo: string | null;
  baseUrl: string;
};

export type Cuerpo = {
  to: string;
  /** Nombre visible: `empresas.nombre`. */
  fromName: string | null;
  subject: string;
  html: string;
  text: string;
};

export type Respuesta = {
  id: string;
  status: string;
  simulated: boolean;
  /** Direcciones riesgosas: el correo se encoló de todas formas. */
  advertencias: string[];
};

type ErrorProveedor = {
  code?: string;
  message?: string;
  retryable?: boolean;
  resetAt?: string;
};

type CuerpoEnviado = {
  id?: string;
  status?: string;
  simulated?: boolean;
  warnings?: { email: string; risk: string }[];
};

type CuerpoError = CuerpoEnviado & { error?: ErrorProveedor };

export class NightmailError extends Error {
  /** `error.code` del proveedor, o uno propio cuando no hubo respuesta. */
  readonly codigo: string;
  /** Status HTTP; `0` si no se pudo conectar. */
  readonly http: number;
  readonly reintentable: boolean;
  /** Segundos hasta poder reintentar (`Retry-After` / `resetAt`). */
  readonly retryAfter: number | null;

  constructor(
    codigo: string,
    message: string,
    http = 0,
    reintentable = false,
    retryAfter: number | null = null
  ) {
    super(message);
    this.name = "NightmailError";
    this.codigo = codigo;
    this.http = http;
    this.reintentable = reintentable;
    this.retryAfter = retryAfter;
  }
}

/** `Retry-After` (segundos o fecha) o `error.resetAt` (instante ISO) → segundos. */
function segundosDeEspera(
  retryAfter: string | null,
  resetAt: string | undefined
): number | null {
  const segundos = Number(retryAfter);
  if (Number.isFinite(segundos) && segundos > 0) return Math.ceil(segundos);

  if (!resetAt) return null;
  const ms = new Date(resetAt).getTime() - Date.now();
  return ms > 0 ? Math.ceil(ms / 1000) : null;
}

export async function enviar(
  credenciales: Credenciales,
  cuerpo: Cuerpo,
  idempotencyKey: string
): Promise<Respuesta> {
  let response: Response;

  try {
    response = await fetch(`${credenciales.baseUrl}/v1/emails/send`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${credenciales.apiKey}`,
        "content-type": "application/json",
        // Clave 1–200 ASCII visibles, sin espacios: `boleto-<id>-<n>`.
        "idempotency-key": idempotencyKey,
      },
      body: JSON.stringify({
        from: credenciales.from,
        ...(cuerpo.fromName ? { fromName: cuerpo.fromName } : {}),
        ...(credenciales.replyTo ? { replyTo: [credenciales.replyTo] } : {}),
        to: cuerpo.to,
        // `marketing` agrega pie y cabeceras de baja: esto es transaccional.
        kind: "transactional",
        subject: cuerpo.subject,
        html: cuerpo.html,
        text: cuerpo.text,
      }),
      // El límite síncrono de Netlify es 10 s: se corta antes y se reintenta.
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new NightmailError(
      "SIN_CONEXION",
      "No se pudo conectar con el proveedor de correos.",
      0,
      true
    );
  }

  const data = (await response.json().catch(() => null)) as CuerpoError | null;

  if (!response.ok || data?.error) {
    const error = data?.error;
    throw new NightmailError(
      error?.code ?? "SIN_RESPUESTA",
      error?.message ?? "El proveedor de correos rechazó el envío.",
      response.status,
      error?.retryable ?? (response.status >= 500 || response.status === 429),
      segundosDeEspera(response.headers.get("retry-after"), error?.resetAt)
    );
  }

  if (!data?.id) {
    throw new NightmailError(
      "SIN_RESPUESTA",
      "El proveedor de correos no devolvió el identificador del envío.",
      response.status,
      true
    );
  }

  return {
    id: data.id,
    status: data.status ?? "queued",
    simulated: data.simulated === true,
    advertencias: (data.warnings ?? []).map((warning) => warning.email),
  };
}
