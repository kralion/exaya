import type { TicketDelivery } from "./canales";
import {
  enviar as enviarCorreo,
  NightmailError,
  type Credenciales,
} from "./nightmail";
import { cuerpoBoleto } from "./plantilla";

/**
 * Canal de correo: arma el contenido, habla con Nightmail y devuelve el estado.
 *
 * Nunca lanza por un rechazo del proveedor: devuelve `FALLIDO`/`DESCONOCIDO` para
 * que el enrutador guarde la fila y la UI pueda reintentar con la misma clave.
 */

const esperar = (ms: number) => new Promise((listo) => setTimeout(listo, ms));

const credenciales = (): Credenciales => ({
  apiKey: process.env.NIGHTMAIL_API_KEY ?? "",
  from: process.env.NIGHTMAIL_FROM ?? "",
  replyTo: process.env.NIGHTMAIL_REPLY_TO?.trim() || null,
  baseUrl: (process.env.NIGHTMAIL_BASE_URL ?? "https://nightmail.dev").replace(
    /\/+$/,
    ""
  ),
});

/** Sin clave o sin remitente no hay nada que intentar: el servidor no está listo. */
const configurado = () =>
  Boolean(process.env.NIGHTMAIL_API_KEY && process.env.NIGHTMAIL_FROM);

/** Nombre visible: la empresa, con `NIGHTMAIL_FROM_NAME` de respaldo. */
const remitente = (nombre: string) =>
  nombre.trim() || process.env.NIGHTMAIL_FROM_NAME?.trim() || null;

/** Lo que el proveedor avisó sin rechazar el envío (queda para soporte). */
const notas = (simulated: boolean, advertencias: string[]) => {
  const avisos = [
    simulated ? "El proveedor simuló el envío (workspace de pruebas)." : null,
    advertencias.length
      ? `Destinatarios riesgosos: ${advertencias.join(", ")}.`
      : null,
  ].filter(Boolean);

  return avisos.length ? avisos.join(" ") : null;
};

/**
 * Un `409 IDEMPOTENCY_IN_PROGRESS` es un envío igual en vuelo: se espera lo que
 * pida el proveedor (con tope) y se repite **la misma clave** una sola vez.
 */
const enviarConEspera = async (
  cuerpo: Parameters<typeof enviarCorreo>[1],
  clave: string
) => {
  const actuales = credenciales();

  try {
    return await enviarCorreo(actuales, cuerpo, clave);
  } catch (error) {
    if (
      !(error instanceof NightmailError) ||
      error.codigo !== "IDEMPOTENCY_IN_PROGRESS"
    ) {
      throw error;
    }

    await esperar(Math.min(error.retryAfter ?? 1, 3) * 1000);
    return await enviarCorreo(actuales, cuerpo, clave);
  }
};

export const entregaEmail: TicketDelivery = {
  canal: "EMAIL",
  configurado,

  async enviar({ boleto, empresa, destinatario, idempotencyKey }) {
    if (!configurado()) {
      return {
        estado: "FALLIDO",
        proveedorMensajeId: null,
        errorCodigo: "NO_CONFIGURADO",
        ultimoError: "Falta NIGHTMAIL_API_KEY o NIGHTMAIL_FROM en el entorno.",
      };
    }

    const { subject, html, text } = cuerpoBoleto(boleto, empresa);

    try {
      const respuesta = await enviarConEspera(
        {
          to: destinatario,
          fromName: remitente(empresa.nombre),
          subject,
          html,
          text,
        },
        idempotencyKey
      );

      return {
        estado: "ENVIADO",
        proveedorMensajeId: respuesta.id,
        errorCodigo: null,
        ultimoError: notas(respuesta.simulated, respuesta.advertencias),
      };
    } catch (error) {
      if (!(error instanceof NightmailError)) throw error;

      // Con `OUTCOME_UNKNOWN` el proveedor pudo haberlo encolado: no se
      // reenvía a ciegas, se revisa en su log.
      const sinConfirmar = error.codigo === "IDEMPOTENCY_OUTCOME_UNKNOWN";

      return {
        estado: sinConfirmar ? "DESCONOCIDO" : "FALLIDO",
        proveedorMensajeId: null,
        errorCodigo: error.codigo,
        ultimoError: error.message,
      };
    }
  },
};
