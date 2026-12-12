import { apiOk } from "@/lib/supabase/shapes";

import type { EntregaEstado, EntregaRow } from "./types";

/** Estado de la última entrega → texto y color de Ant Design. */
const ESTADOS: Record<EntregaEstado, { color: string; texto: string }> = {
  PENDIENTE: { color: "processing", texto: "Enviando" },
  ENVIADO: { color: "success", texto: "Enviado (en cola)" },
  ENTREGADO: { color: "success", texto: "Entregado" },
  FALLIDO: { color: "error", texto: "Falló" },
  REBOTADO: { color: "error", texto: "Rebotó" },
  DESCONOCIDO: { color: "warning", texto: "Sin confirmar" },
};

/**
 * Estado de la fila → color y texto.
 *
 * Un `sent` de WhatsApp sí está enviado; el `ENVIADO` del correo es un `202` en
 * cola del proveedor, así que el texto cambia con el canal.
 */
const estadoDe = (row: EntregaRow) => {
  const estado = ESTADOS[row.estado as EntregaEstado];
  if (!estado) return null;
  if (row.estado === "ENVIADO" && row.canal === "WHATSAPP") {
    return { color: estado.color, texto: "Enviado" };
  }
  return estado;
};

/** `202` del proveedor de correos es "en cola": el texto no promete entrega. */
const mensajeDe = (row: EntregaRow): string => {
  const whatsapp = row.canal === "WHATSAPP";

  if (row.estado === "PENDIENTE") {
    return `Enviando el boleto a ${row.destinatario}…`;
  }
  if (row.estado === "ENTREGADO") {
    return `El pasajero recibió el boleto en ${row.destinatario}`;
  }
  if (row.estado === "REBOTADO") {
    return `El correo ${row.destinatario} rebotó. Pide otro correo al pasajero.`;
  }
  if (row.estado === "ENVIADO") {
    return whatsapp
      ? `Boleto enviado por WhatsApp a ${row.destinatario}`
      : `Boleto enviado a ${row.destinatario}`;
  }
  if (row.estado === "DESCONOCIDO") {
    return whatsapp
      ? "No sabemos si el WhatsApp salió. Revísalo antes de reenviar."
      : "No sabemos si el correo salió. Revísalo antes de reenviar.";
  }
  if (whatsapp) {
    if (row.error_codigo === "131026") {
      return "Ese número no tiene WhatsApp. Verifícalo con el pasajero.";
    }
    if (row.error_codigo === "NO_CONFIGURADO") {
      return "El envío por WhatsApp no está configurado en el servidor.";
    }
    if (row.error_codigo === "RATE_LIMIT") {
      return "Se alcanzó el límite de envíos de WhatsApp. Reintenta en unos minutos.";
    }
    return "No se pudo enviar el WhatsApp. Reintenta.";
  }
  if (row.error_codigo === "RECIPIENT_INELIGIBLE") {
    return "Ese correo no puede recibir envíos (rebotó o pidió no recibir).";
  }
  if (row.error_codigo === "BALANCE_EXHAUSTED") {
    return "El proveedor de correos no tiene saldo.";
  }
  return "No se pudo enviar el correo. Reintenta.";
};

/** Última entrega del boleto → `Tag` y mensaje; `null` si no hubo ninguna. */
export const entregaAviso = (row: EntregaRow | undefined) => {
  if (!row) return null;

  return {
    color: estadoDe(row)?.color ?? "default",
    texto: estadoDe(row)?.texto ?? row.estado,
    mensaje: mensajeDe(row),
  };
};

/** Respuesta del envío: la fila más el mensaje que muestra la UI. */
export const enviadoBoleto = (row: EntregaRow) => {
  const yaSalio = row.estado === "ENVIADO" || row.estado === "ENTREGADO";

  if (row.reenviado) {
    return { ...apiOk(row), message: `Boleto reenviado a ${row.destinatario}` };
  }
  if (yaSalio) {
    return {
      ...apiOk(row),
      message: `Este boleto ya se envió a ${row.destinatario}`,
    };
  }

  return { ...apiOk(row), message: mensajeDe(row) };
};
