import { createHmac, timingSafeEqual } from "node:crypto";

import { json } from "../auth";

import {
  actualizarEntrega,
  entregaPorWamid,
  registrarEvento,
  type CambiosEntrega,
  type Entrega,
  type EntregaEstado,
} from "./db";

/**
 * Estados de WhatsApp: el webhook los mueve **sólo hacia adelante**.
 *
 * `delivered` y `read` son el mismo `ENTREGADO` (una confirmación de lectura no
 * es un estado nuevo) y `FALLIDO` es terminal, así que un `sent` que llega tarde
 * no deshace un `delivered`.
 *
 * El webhook es público: no hay sesión, la autenticidad la da la firma HMAC del
 * **cuerpo crudo** con `KAPSO_WEBHOOK_SECRET`. Kapso reintenta a los 10 s y a
 * los 40 s, así que `X-Idempotency-Key` se guarda en `entrega_eventos` y un
 * duplicado contesta `200` sin tocar la fila. Nada pesado aquí: ni PDF ni
 * llamadas al proveedor, porque la respuesta tiene que salir en menos de 10 s.
 */

type EstadoMeta = {
  status?: string;
  timestamp?: string;
  errors?: { code?: number | string; message?: string; title?: string }[];
};

type Payload = {
  event?: string;
  /** El número que recibió el mensaje: sólo para diagnóstico (es compartido). */
  phone_number_id?: string;
  message?: { id?: string; kapso?: { statuses?: EstadoMeta[] } };
};

const RANGO: Record<string, number> = {
  PENDIENTE: 0,
  DESCONOCIDO: 1,
  ENVIADO: 2,
  ENTREGADO: 3,
  FALLIDO: 4,
  REBOTADO: 4,
};

/** Evento de Kapso → estado de la fila; `null` si no es de estados. */
function estadoDeEvento(evento: string): EntregaEstado | null {
  switch (evento) {
    case "whatsapp.message.sent":
      return "ENVIADO";
    case "whatsapp.message.delivered":
    case "whatsapp.message.read":
      return "ENTREGADO";
    case "whatsapp.message.failed":
      return "FALLIDO";
    default:
      return null;
  }
}

/** El instante del último estado de Meta (segundos), o ahora. */
function fechaDeEstado(estado: EstadoMeta | undefined): string {
  const segundos = Number(estado?.timestamp);
  if (Number.isFinite(segundos) && segundos > 0) {
    return new Date(segundos * 1000).toISOString();
  }
  return new Date().toISOString();
}

/** HMAC-SHA256 hexadecimal del cuerpo **crudo**, comparado en tiempo constante. */
function firmaValida(
  crudo: string,
  firma: string | null,
  secreto: string
): boolean {
  if (!firma) return false;

  const esperada = createHmac("sha256", secreto).update(crudo).digest();
  const recibida = Buffer.from(firma, "hex");

  // `timingSafeEqual` lanza si los largos difieren: se compara primero.
  return (
    recibida.length === esperada.length &&
    timingSafeEqual(recibida, esperada)
  );
}

/**
 * Aplica el estado a la fila.
 *
 * El tenant no sale de `phone_number_id` (en el MVP es el mismo número para
 * todas las empresas): sale de la entrega que se encontró por el wamid.
 */
async function aplicarEstado(
  entrega: Entrega,
  estado: EntregaEstado,
  estados: EstadoMeta[]
): Promise<void> {
  const actual = RANGO[entrega.estado] ?? 0;
  const siguiente = RANGO[estado] ?? 0;
  if (siguiente <= actual) return;

  const ultimo = estados[estados.length - 1];
  const error = ultimo?.errors?.[0];
  const cuando = fechaDeEstado(ultimo);

  const campos: CambiosEntrega = { estado };

  if (estado === "ENVIADO") {
    campos.enviado_at = entrega.enviado_at ?? cuando;
  }
  if (estado === "ENTREGADO") {
    campos.entregado_at = cuando;
  }
  if (estado === "FALLIDO") {
    campos.error_codigo =
      error?.code != null ? String(error.code) : entrega.error_codigo;
    campos.ultimo_error =
      error?.message ?? error?.title ?? entrega.ultimo_error;
  }

  await actualizarEntrega(entrega.id, campos);
}

export async function webhookKapso(request: Request): Promise<Response> {
  const secreto = process.env.KAPSO_WEBHOOK_SECRET;
  if (!secreto) {
    // Falla ruidoso: sin secreto nadie puede verificar la firma.
    console.error("webhook kapso: falta KAPSO_WEBHOOK_SECRET");
    return json(
      { status: "error", message: "Falta configuración del servidor" },
      500
    );
  }

  // La firma es sobre los bytes que mandó Kapso: `JSON.stringify(body)` no los
  // reproduce (orden de claves, espacios, escapes unicode).
  const crudo = await request.text();
  const firma = request.headers.get("x-webhook-signature");
  if (!firmaValida(crudo, firma, secreto)) {
    console.error("webhook kapso: firma inválida");
    return json({ status: "error", message: "Firma inválida" }, 401);
  }

  let cuerpo: Payload;
  try {
    cuerpo = JSON.parse(crudo) as Payload;
  } catch {
    return json({ status: "error", message: "Payload inválido" }, 400);
  }

  const evento =
    request.headers.get("x-webhook-event") ?? cuerpo.event ?? "desconocido";
  const wamid = cuerpo.message?.id ?? null;
  const estados = cuerpo.message?.kapso?.statuses ?? [];
  const estado = estadoDeEvento(evento);
  const instante = estados[estados.length - 1]?.timestamp ?? "-";

  // La entrega se busca por el wamid. Si el webhook adelantó al insert, se lee
  // una vez más antes de guardar el evento sin entrega: la fila del evento y
  // `biz_opaque_callback_data` son el camino de reconciliación.
  let entrega = wamid ? await entregaPorWamid(wamid) : null;
  if (!entrega && wamid && estado) {
    await new Promise((listo) => setTimeout(listo, 300));
    entrega = await entregaPorWamid(wamid);
  }

  const nuevo = await registrarEvento({
    // Si faltara la cabecera, la clave se arma con el wamid y el instante del
    // último estado, que es lo que se repite en un reintento.
    idempotencia:
      request.headers.get("x-idempotency-key") ||
      `${wamid ?? "sin-mensaje"}:${evento}:${instante}`,
    evento,
    proveedor_mensaje_id: wamid,
    entrega_id: entrega?.id ?? null,
    payload: cuerpo,
  });

  if (!nuevo) return json({ status: "success", response: "duplicado" });

  if (entrega && estado) await aplicarEstado(entrega, estado, estados);

  return json({ status: "success" });
}
