import type {
  EntradaEntrega,
  ResultadoEntrega,
  TicketDelivery,
} from "./canales";
import {
  configuracionWhatsapp,
  credencialesWhatsapp,
  type BoletoEntrega,
  type Empresa,
} from "./db";
import {
  enviar as enviarKapso,
  KapsoError,
  subirMedia,
  type CuerpoEnvio,
} from "./kapso";
import { fechaLima } from "./plantilla";
import { ticketPdf } from "./ticket-pdf";

/**
 * Canal de WhatsApp: arma el contenido, habla con Kapso y devuelve el estado.
 *
 * Nunca lanza por un rechazo del proveedor: devuelve `FALLIDO`/`DESCONOCIDO` para
 * que el enrutador guarde la fila y el vendedor pueda reintentar con la misma
 * clave. Siempre se manda una plantilla: el texto libre sólo vale dentro de las
 * 24 h del último mensaje del pasajero, y un boleto vendido en agencia no tiene
 * esa ventana abierta.
 */

const MAXIMO_PARAMETRO = 1024;

/** Un reintento por límite de Kapso: `Retry-After` con tope de 5 s (límite 10 s). */
const ESPERA_MAXIMA = 5000;

const esperar = (ms: number) => new Promise((listo) => setTimeout(listo, ms));

/** El número compartido del MVP: sin clave y sin número no hay nada que enviar. */
const configurado = () =>
  Boolean(process.env.KAPSO_API_KEY && process.env.KAPSO_PHONE_NUMBER_ID);

/** `KAPSO_MODO_TEXTO` sólo para dev y sandbox, que no tienen plantillas. */
const modoTexto = () => Boolean(process.env.KAPSO_MODO_TEXTO);

/**
 * E.164 con el `+` (`+51987654321`) desde lo que escribe el vendedor.
 *
 * `987654321`, `51 987 654 321` y `+51987654321` dan lo mismo; 8 dígitos, un
 * fijo o un número de otro país dan `null` (los pasajeros son de Perú y un envío
 * al país equivocado cuesta un mensaje).
 */
export function normalizarTelefono(
  valor: string | null | undefined
): string | null {
  const digitos = (valor ?? "").replace(/\D/g, "");
  const nacional =
    digitos.length === 11 && digitos.startsWith("51")
      ? digitos.slice(2)
      : digitos;

  return /^9\d{8}$/.test(nacional) ? `+51${nacional}` : null;
}

/** El mismo número **sin** el `+`: es lo que espera WhatsApp en `to`. */
const aWhatsapp = (destinatario: string) => destinatario.replace(/\D/g, "");

/** Meta rechaza parámetros vacíos, con saltos de línea y de más de 1.024. */
const colapsar = (valor: string | null | undefined, respaldo: string) => {
  const texto = (valor ?? "").replace(/\s+/g, " ").trim() || respaldo;
  return texto.length > MAXIMO_PARAMETRO
    ? texto.slice(0, MAXIMO_PARAMETRO)
    : texto;
};

/** Los seis parámetros del body, en el orden de la plantilla aprobada. */
export type ParametrosBoleto = [
  string,
  string,
  string,
  string,
  string,
  string
];

export function armarParametros(
  boleto: BoletoEntrega,
  empresa: Empresa
): ParametrosBoleto {
  const salida = fechaLima(boleto.viaje.salida);
  const ruta = boleto.viaje.ruta;

  return [
    // El nombre de la empresa va en el cuerpo: el número es compartido y su
    // perfil es nuestro, no el de la empresa que vende.
    colapsar(boleto.pasajero_nombres, "Pasajero"),
    colapsar(boleto.codigo, "-"),
    colapsar(`${ruta.ciudad_origen} - ${ruta.ciudad_destino}`, "-"),
    colapsar(`${salida.fecha} ${salida.hora}`, "-"),
    colapsar(String(boleto.asiento), "-"),
    colapsar(empresa.nombre, "-"),
  ];
}

/** El mismo texto de la plantilla, ya con los parámetros puestos. */
function mensajeTexto(boleto: BoletoEntrega, empresa: Empresa): string {
  const [pasajero, codigo, ruta, salida, asiento, emisor] = armarParametros(
    boleto,
    empresa
  );

  return [
    `¡Hola ${pasajero}! Tu boleto ${codigo} está listo.`,
    `Ruta: ${ruta}`,
    `Salida: ${salida}`,
    `Asiento: ${asiento}`,
    `Emitido por ${emisor}`,
    "Presenta este archivo al momento de abordar.",
  ].join("\n");
}

/** `boleto-B001-000123.pdf`, el nombre con el que llega el archivo. */
export const nombreArchivo = (boleto: BoletoEntrega) =>
  `boleto-${boleto.codigo}.pdf`;

function cuerpoTexto(
  boleto: BoletoEntrega,
  empresa: Empresa,
  destinatario: string,
  idempotencyKey: string
): CuerpoEnvio {
  return {
    messaging_product: "whatsapp",
    to: aWhatsapp(destinatario),
    type: "text",
    biz_opaque_callback_data: idempotencyKey,
    text: { body: mensajeTexto(boleto, empresa) },
  };
}

function cuerpoPlantilla(input: {
  destinatario: string;
  idempotencyKey: string;
  plantilla: string;
  idioma: string;
  mediaId: string;
  nombre: string;
  parametros: ParametrosBoleto;
}): CuerpoEnvio {
  return {
    messaging_product: "whatsapp",
    to: aWhatsapp(input.destinatario),
    type: "template",
    // Kapso la devuelve en cada webhook: es la clave de reconciliación cuando
    // el wamid no encuentra la fila.
    biz_opaque_callback_data: input.idempotencyKey,
    template: {
      name: input.plantilla,
      language: { code: input.idioma },
      components: [
        {
          type: "header",
          parameters: [
            {
              type: "document",
              document: { id: input.mediaId, filename: input.nombre },
            },
          ],
        },
        {
          type: "body",
          parameters: input.parametros.map((texto) => ({
            type: "text" as const,
            text: texto,
          })),
        },
      ],
    },
  };
}

/** Un `429` es un envío que no salió: se espera lo que pida Kapso y se repite. */
async function enviarConEspera(
  llamada: () => Promise<string>
): Promise<string> {
  try {
    return await llamada();
  } catch (error) {
    if (!(error instanceof KapsoError) || error.http !== 429) throw error;

    await esperar(Math.min((error.retryAfter ?? 1) * 1000, ESPERA_MAXIMA));
    return await llamada();
  }
}

const fallido = (
  codigo: string | null,
  mensaje: string
): ResultadoEntrega => ({
  estado: "FALLIDO",
  proveedorMensajeId: null,
  errorCodigo: codigo,
  ultimoError: mensaje,
});

/**
 * Rechazo del proveedor → estado de la fila.
 *
 * Los códigos de Meta dicen qué hacer y son configuración, no culpa del
 * pasajero; lo que no se puede clasificar (5xx, timeout, red) queda
 * `DESCONOCIDO`, porque el mensaje pudo haber salido y un reenvío a ciegas
 * costaría otro mensaje.
 */
function deError(error: unknown): ResultadoEntrega {
  if (!(error instanceof KapsoError)) {
    return {
      estado: "DESCONOCIDO",
      proveedorMensajeId: null,
      errorCodigo: "SIN_CONFIRMACION",
      ultimoError:
        error instanceof Error ? error.message : "Error inesperado.",
    };
  }

  const codigo = error.codigo;

  if (error.http === 401 || error.http === 403 || codigo === "190") {
    return fallido(
      codigo ?? "NO_AUTORIZADO",
      "La clave de Kapso no es válida: avisa al soporte."
    );
  }
  if (codigo === "131026") {
    return fallido(codigo, "El número del pasajero no tiene WhatsApp.");
  }
  if (codigo === "131047") {
    return fallido(
      codigo,
      "La conversación de WhatsApp del pasajero está cerrada."
    );
  }
  if (codigo === "131030") {
    return fallido(
      codigo,
      "El número no está en la lista de destinatarios de prueba."
    );
  }
  if (codigo === "132000" || codigo === "132001") {
    return fallido(
      codigo,
      "La plantilla no coincide con la aprobada: avisa al soporte."
    );
  }
  if (error.http === 429) {
    return fallido("RATE_LIMIT", "Se alcanzó el límite de envíos de Kapso.");
  }
  if (error.http >= 400 && error.http < 500) {
    return fallido(codigo ?? "RECHAZADO", error.message);
  }

  return {
    estado: "DESCONOCIDO",
    proveedorMensajeId: null,
    errorCodigo: codigo ?? "SIN_CONFIRMACION",
    ultimoError: error.message,
  };
}

export const entregaWhatsapp: TicketDelivery = {
  canal: "WHATSAPP",
  configurado,

  async enviar({
    boleto,
    empresa: empresaDelBoleto,
    destinatario,
    idempotencyKey,
  }: EntradaEntrega) {
    if (!configurado()) {
      return {
        estado: "FALLIDO",
        proveedorMensajeId: null,
        errorCodigo: "NO_CONFIGURADO",
        ultimoError: "Falta KAPSO_API_KEY o KAPSO_PHONE_NUMBER_ID.",
      };
    }

    const credenciales = await credencialesWhatsapp(boleto.tenant_id);
    if (!credenciales) {
      return {
        estado: "FALLIDO",
        proveedorMensajeId: null,
        errorCodigo: "NO_CONFIGURADO",
        ultimoError: "La empresa no tiene número de WhatsApp configurado.",
      };
    }

    try {
      if (modoTexto()) {
        const id = await enviarConEspera(() =>
          enviarKapso(
            credenciales,
            cuerpoTexto(boleto, empresaDelBoleto, destinatario, idempotencyKey)
          )
        );

        return {
          estado: "ENVIADO",
          proveedorMensajeId: id,
          errorCodigo: null,
          ultimoError: null,
        };
      }

      const configuracion = await configuracionWhatsapp(boleto.tenant_id);
      const nombre = nombreArchivo(boleto);
      const mediaId = await subirMedia(credenciales, {
        nombre,
        bytes: ticketPdf(boleto, empresaDelBoleto),
      });

      const id = await enviarConEspera(() =>
        enviarKapso(
          credenciales,
          cuerpoPlantilla({
            destinatario,
            idempotencyKey,
            plantilla:
              process.env.KAPSO_TEMPLATE_BOLETO?.trim() ||
              configuracion?.plantilla ||
              "ticket_confirmacion",
            idioma: configuracion?.idioma || "es",
            mediaId,
            nombre,
            parametros: armarParametros(boleto, empresaDelBoleto),
          })
        )
      );

      return {
        estado: "ENVIADO",
        proveedorMensajeId: id,
        errorCodigo: null,
        ultimoError: null,
      };
    } catch (error) {
      return deError(error);
    }
  },
};
