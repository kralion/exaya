/**
 * Kapso: envío por WhatsApp Business con la API de Meta que Kapso expone.
 *
 * `POST {base}/{phone_number_id}/messages` con `X-API-Key` (un bearer también
 * sirve, que es lo que mantiene compatible el código de Cloud API). La versión de
 * Meta va **en el path** (`v24.0`), y por eso es parte de la base.
 *
 * La respuesta del envío **no** trae sobre `data`: el wamid está en
 * `messages[0].id`.
 *
 * Los rechazos llegan en dos formas y hay que entender las dos: la de Meta
 * `{ error: { message, type, code, error_subcode, fbtrace_id } }` y la propia de
 * Kapso `{ error: "Rate limit exceeded", message: "..." }`.
 *
 * El documento del boleto va por `POST {base}/{phone_number_id}/media`
 * (multipart: `messaging_product=whatsapp` y `file`) → `{ id }`; nunca por una
 * URL pública, así que el archivo no existe en ninguna dirección.
 *
 * Docs: https://docs.kapso.ai
 */
import type { CredencialesWhatsapp } from "./db";

const VERSION = "v24.0";
const BASE_POR_DEFECTO = `https://api.kapso.ai/meta/whatsapp/${VERSION}`;

/** Base con la versión de Meta dentro, para que subirla sea una variable. */
export function baseUrl(): string {
  return (process.env.KAPSO_API_BASE ?? BASE_POR_DEFECTO).replace(/\/+$/, "");
}

/** Un parámetro del template: texto o el documento de la cabecera. */
export type ParametroPlantilla =
  | { type: "text"; text: string }
  | { type: "document"; document: { id: string; filename: string } };

export type CuerpoEnvio = {
  messaging_product: "whatsapp";
  /** E.164 **sin** el `+`: `51987654321`. */
  to: string;
  type: "text" | "template";
  /** Clave de idempotencia (`boleto-<id>-<n>`): Kapso la devuelve en el webhook. */
  biz_opaque_callback_data?: string;
  text?: { body: string };
  template?: {
    name: string;
    language: { code: string };
    components: {
      type: "header" | "body";
      parameters: ParametroPlantilla[];
    }[];
  };
};

type ErrorMeta = {
  message?: string;
  type?: string;
  code?: number | string;
  error_subcode?: number;
  fbtrace_id?: string;
};

type CuerpoEnvioEnviado = { messages?: { id?: string }[] };
type CuerpoMedia = { id?: string };
type CuerpoError = {
  error?: ErrorMeta | string;
  message?: string;
};

/** Respuesta del proveedor que no es `ok`: guarda lo que la UI necesita decir. */
export class KapsoError extends Error {
  /** Status HTTP; `0` si no se pudo conectar (timeout o red). */
  readonly http: number;
  /** Código de Meta (`131026`, `132000`, `190`) o el texto de Kapso. */
  readonly codigo: string | null;
  readonly reintentable: boolean;
  /** Segundos hasta poder reintentar (`Retry-After`). */
  readonly retryAfter: number | null;

  constructor(
    mensaje: string,
    http = 0,
    codigo: string | null = null,
    reintentable = false,
    retryAfter: number | null = null
  ) {
    super(mensaje);
    this.name = "KapsoError";
    this.http = http;
    this.codigo = codigo;
    this.reintentable = reintentable;
    this.retryAfter = retryAfter;
  }
}

/** `Retry-After` en segundos o como fecha → segundos, o `null`. */
function segundosDeEspera(valor: string | null): number | null {
  if (!valor) return null;

  const segundos = Number(valor);
  if (Number.isFinite(segundos) && segundos > 0) return Math.ceil(segundos);

  const ms = new Date(valor).getTime() - Date.now();
  return ms > 0 ? Math.ceil(ms / 1000) : null;
}

/** Una respuesta que no es `ok`, con las dos formas de error del proveedor. */
async function fallar(respuesta: Response): Promise<KapsoError> {
  const json = await respuesta.json().catch(() => null);
  const cuerpo = json as CuerpoError | null;
  const error = cuerpo?.error;
  const meta = error && typeof error === "object" ? error : null;

  return new KapsoError(
    meta?.message ??
      cuerpo?.message ??
      (typeof error === "string" ? error : "Kapso rechazó la petición."),
    respuesta.status,
    meta?.code != null
      ? String(meta.code)
      : typeof error === "string"
      ? error
      : null,
    respuesta.status === 429 || respuesta.status >= 500,
    segundosDeEspera(respuesta.headers.get("retry-after"))
  );
}

/** Sube el documento del boleto y devuelve el id de media de Meta. */
export async function subirMedia(
  credenciales: CredencialesWhatsapp,
  archivo: { nombre: string; bytes: Uint8Array }
): Promise<string> {
  const forma = new FormData();
  forma.append("messaging_product", "whatsapp");
  forma.append(
    "file",
    new Blob([new Uint8Array(archivo.bytes)], { type: "application/pdf" }),
    archivo.nombre
  );

  const respuesta = await fetch(
    `${baseUrl()}/${credenciales.phoneNumberId}/media`,
    {
      method: "POST",
      headers: { "X-API-Key": credenciales.apiKey },
      body: forma,
    }
  );

  if (!respuesta.ok) throw await fallar(respuesta);

  const json = await respuesta.json().catch(() => null);
  const datos = json as CuerpoMedia | null;
  if (!datos?.id) {
    throw new KapsoError(
      "Kapso no devolvió el id del archivo.",
      respuesta.status,
      "SIN_MEDIA",
      true
    );
  }

  return datos.id;
}

/** Envía el mensaje y devuelve el wamid (el id que sigue el webhook). */
export async function enviar(
  credenciales: CredencialesWhatsapp,
  cuerpo: CuerpoEnvio
): Promise<string> {
  let respuesta: Response;

  try {
    respuesta = await fetch(
      `${baseUrl()}/${credenciales.phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          "X-API-Key": credenciales.apiKey,
          "content-type": "application/json",
        },
        body: JSON.stringify(cuerpo),
        // El límite síncrono de Netlify es 10 s: se corta antes y se reintenta.
        signal: AbortSignal.timeout(8000),
      }
    );
  } catch {
    throw new KapsoError(
      "No se pudo conectar con Kapso.",
      0,
      "SIN_CONEXION",
      true
    );
  }

  if (!respuesta.ok) throw await fallar(respuesta);

  const json = await respuesta.json().catch(() => null);
  const datos = json as CuerpoEnvioEnviado | null;
  const id = datos?.messages?.[0]?.id;
  if (!id) {
    throw new KapsoError(
      "Kapso no devolvió el id del mensaje.",
      respuesta.status,
      "SIN_RESPUESTA",
      true
    );
  }

  return id;
}
