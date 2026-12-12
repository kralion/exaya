import { ApiError, caller, fail, json } from "../auth";

import { canalDe, canalesConfigurados } from "./canales";
import {
  actualizarEntrega,
  boletoDeTenant,
  configuracionWhatsapp,
  crearEntrega,
  empresaDeTenant,
  entregasDeBoleto,
  guardarEmailBoleto,
  guardarTelefonoBoleto,
  intentosDeClave,
  siguienteClaveIdempotencia,
  ultimaEntrega,
  type Entrega,
} from "./db";
import { nombreArchivo, normalizarTelefono } from "./whatsapp";
import { ticketPdf } from "./ticket-pdf";
import { webhookKapso } from "./webhook";

/**
 * Entrega del boleto al pasajero.
 *
 * `GET  /api/entregas/canales`            — cualquier usuario de la empresa
 * `POST /api/entregas/boletos/:id/email`  — envía por correo (idempotente)
 * `POST /api/entregas/boletos/:id/whatsapp` — envía por WhatsApp (idempotente)
 * `GET  /api/entregas/boletos/:id`        — historial del boleto
 * `GET  /api/entregas/boletos/:id/pdf`    — el PDF del boleto (temporal)
 * `POST /api/entregas/webhooks/kapso`      — estados de WhatsApp (público, HMAC)
 *
 * Cualquiera que venda puede enviar (`USER` incluido): es parte de la venta, no
 * de la administración. Las lecturas y escrituras de `entregas` van con service
 * role, siempre filtradas por `tenant_id`.
 */
const ok = (response: unknown) => json({ status: "success", response });

const CORREO = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

type Payload = { email?: string; reenviar?: boolean };
type PayloadWhatsapp = { telefono?: string; reenviar?: boolean };

const idDe = (valor: string | undefined): number => {
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError("VALIDATION", "El id del boleto no es válido.");
  }
  return id;
};

/** Mensaje para la UI a partir del `error_codigo` que guardó el canal. */
const aApiError = (entrega: Entrega): ApiError => {
  const codigo = entrega.error_codigo ?? "";

  if (codigo.startsWith("BUILTIN_DOMAIN")) {
    // El dominio propio no está verificado (o se usó el dominio interno).
    return new ApiError(
      "CONFLICT",
      "El dominio de envío no está verificado: avisa al soporte."
    );
  }

  switch (codigo) {
    case "NO_CONFIGURADO":
    case "UNAUTHORIZED":
    case "FORBIDDEN":
      return new ApiError(
        "CONFLICT",
        "El envío de correos no está configurado en el servidor."
      );
    case "BALANCE_EXHAUSTED":
      return new ApiError(
        "CONFLICT",
        "El proveedor de correos no tiene saldo."
      );
    case "RECIPIENT_INELIGIBLE":
      return new ApiError(
        "VALIDATION",
        "Ese correo no puede recibir envíos (rebotó o pidió no recibir)."
      );
    case "RATE_LIMITED":
    case "RAMP_LIMIT_REACHED":
    case "BUILTIN_DOMAIN_LIMIT":
      return new ApiError(
        "UNKNOWN",
        "Se alcanzó el límite de envíos. Reintenta en unos minutos."
      );
    case "IDEMPOTENCY_IN_PROGRESS":
      return new ApiError("UNKNOWN", "Reintenta en un momento.");
    case "IDEMPOTENCY_CONFLICT":
      // El body cambió entre intentos: es un error nuestro, nunca se reintenta.
      return new ApiError(
        "UNKNOWN",
        "El correo cambió entre intentos. Avisa al soporte antes de reenviar."
      );
    case "IDEMPOTENCY_OUTCOME_UNKNOWN":
      return new ApiError(
        "UNKNOWN",
        "No sabemos si salió; revísalo en el proveedor antes de reenviar."
      );
    default:
      if (entrega.estado === "DESCONOCIDO") {
        return new ApiError(
          "UNKNOWN",
          "No sabemos si el correo salió; revísalo antes de reenviar."
        );
      }
      return new ApiError("UNKNOWN", "No se pudo enviar el correo. Reintenta.");
  }
};

async function envioBoletoEmail(request: Request, boletoId: number) {
  const perfil = await caller(request);
  const payload = (await request.json().catch(() => null)) as Payload | null;
  const correo = (payload?.email ?? "").trim();

  if (correo && (correo.length > 254 || !CORREO.test(correo))) {
    throw new ApiError("VALIDATION", "El correo no es válido.");
  }

  const boleto = await boletoDeTenant(boletoId, perfil.tenant_id);
  // Un boleto de otra empresa es `404`, nunca `403`: no se filtra su existencia.
  if (!boleto) throw new ApiError("NOT_FOUND", "El boleto no existe.");
  if (boleto.estado !== "PAGADO") {
    throw new ApiError(
      "VALIDATION",
      "Sólo se envía el boleto de una venta pagada."
    );
  }

  const destinatario = correo || boleto.pasajero_email?.trim() || "";
  if (!destinatario) {
    throw new ApiError("VALIDATION", "Falta el correo del pasajero.");
  }

  // Se guarda en el mismo envío: el siguiente viene con el campo puesto.
  if (correo && !boleto.pasajero_email) {
    await guardarEmailBoleto(boleto.id, perfil.tenant_id, correo);
  }

  const canal = canalDe("EMAIL");
  if (!canal) {
    throw new ApiError(
      "CONFLICT",
      "El envío de correos no está configurado en el servidor."
    );
  }

  const reenviar = payload?.reenviar === true;
  const previa = await ultimaEntrega(boleto.id, canal.canal);

  if (previa?.estado === "PENDIENTE") {
    throw new ApiError("CONFLICT", "Hay un envío en curso para este boleto.");
  }
  // Ya salió: sin "Reenviar" no se vuelve a llamar al proveedor.
  if (
    previa &&
    (previa.estado === "ENVIADO" || previa.estado === "ENTREGADO") &&
    !reenviar
  ) {
    return ok({ ...previa, reenviado: false });
  }

  const clave = `boleto-${boleto.id}-${await siguienteClaveIdempotencia(
    boleto.id,
    canal.canal
  )}`;
  const empresa = await empresaDeTenant(perfil.tenant_id);

  let entrega: Entrega;
  try {
    // La fila `PENDIENTE` va antes del proveedor: un fallo deja rastro visible.
    entrega = await crearEntrega({
      tenant_id: perfil.tenant_id,
      boleto_id: boleto.id,
      canal: canal.canal,
      destinatario,
      idempotency_key: clave,
      intentos: await intentosDeClave(boleto.id, canal.canal, clave),
    });
  } catch (error) {
    // El índice parcial de la tabla: un envío en vuelo por boleto y canal.
    if ((error as { code?: string } | null)?.code === "23505") {
      throw new ApiError("CONFLICT", "Hay un envío en curso para este boleto.");
    }
    throw error;
  }

  const resultado = await canal.enviar({
    boleto,
    empresa,
    destinatario,
    idempotencyKey: clave,
    entrega,
  });

  const enviado = resultado.estado === "ENVIADO";

  const fila = await actualizarEntrega(entrega.id, {
    estado: resultado.estado,
    proveedor_mensaje_id: resultado.proveedorMensajeId,
    error_codigo: resultado.errorCodigo,
    ultimo_error: resultado.ultimoError,
    enviado_at: enviado ? new Date().toISOString() : null,
  });

  if (fila.estado !== "ENVIADO") throw aApiError(fila);

  return ok({ ...fila, reenviado });
}

async function historialBoleto(request: Request, boletoId: number) {
  const perfil = await caller(request);
  const boleto = await boletoDeTenant(boletoId, perfil.tenant_id);
  if (!boleto) throw new ApiError("NOT_FOUND", "El boleto no existe.");

  return ok(await entregasDeBoleto(boleto.id, perfil.tenant_id));
}

/** Mensaje para la UI a partir del `error_codigo` que guardó el canal. */
const aApiErrorWhatsapp = (entrega: Entrega): ApiError => {
  switch (entrega.error_codigo) {
    case "NO_CONFIGURADO":
      return new ApiError(
        "CONFLICT",
        "El envío por WhatsApp no está configurado en el servidor."
      );
    case "NO_AUTORIZADO":
      return new ApiError(
        "CONFLICT",
        "La clave de Kapso no es válida: avisa al soporte."
      );
    case "131026":
      return new ApiError(
        "VALIDATION",
        "El número del pasajero no tiene WhatsApp."
      );
    case "131047":
      return new ApiError(
        "CONFLICT",
        "El pasajero no tiene una conversación abierta: avisa al soporte."
      );
    case "131030":
      return new ApiError(
        "CONFLICT",
        "El número no está en la lista de destinatarios de prueba."
      );
    case "132000":
    case "132001":
      return new ApiError(
        "CONFLICT",
        "La plantilla no coincide con la aprobada: avisa al soporte."
      );
    case "RATE_LIMIT":
      return new ApiError(
        "UNKNOWN",
        "Se alcanzó el límite de envíos. Reintenta en unos minutos."
      );
    default:
      return entrega.estado === "DESCONOCIDO"
        ? new ApiError(
            "UNKNOWN",
            "No sabemos si el WhatsApp salió; revísalo antes de reenviar."
          )
        : new ApiError("UNKNOWN", "No se pudo enviar el WhatsApp. Reintenta.");
  }
};

async function envioBoletoWhatsapp(request: Request, boletoId: number) {
  const perfil = await caller(request);
  const cuerpo = await request.json().catch(() => null);
  const payload = cuerpo as PayloadWhatsapp | null;

  const boleto = await boletoDeTenant(boletoId, perfil.tenant_id);
  // Un boleto de otra empresa es `404`, nunca `403`: no se filtra su existencia.
  if (!boleto) throw new ApiError("NOT_FOUND", "El boleto no existe.");
  if (boleto.estado !== "PAGADO") {
    throw new ApiError(
      "VALIDATION",
      "Sólo se envía el boleto de una venta pagada."
    );
  }

  // El número es compartido: cada empresa decide si puede enviar por él.
  const configuracion = await configuracionWhatsapp(perfil.tenant_id);
  if (!configuracion?.activo) {
    throw new ApiError(
      "CONFLICT",
      "El envío por WhatsApp no está habilitado para esta empresa."
    );
  }

  const canal = canalDe("WHATSAPP");
  if (!canal) {
    throw new ApiError(
      "CONFLICT",
      "El envío por WhatsApp no está configurado en el servidor."
    );
  }

  // El celular que escribe el vendedor gana; si el boleto no tiene, se guarda.
  const escrito = (payload?.telefono ?? "").trim();
  const telefono = normalizarTelefono(escrito);
  if (escrito && !telefono) {
    throw new ApiError("VALIDATION", "El celular del pasajero no es válido.");
  }

  const destinatario = telefono ?? boleto.pasajero_telefono ?? "";
  if (!destinatario) {
    throw new ApiError("VALIDATION", "Falta el celular del pasajero.");
  }
  if (telefono && !boleto.pasajero_telefono) {
    await guardarTelefonoBoleto(boleto.id, perfil.tenant_id, telefono);
  }

  const reenviar = payload?.reenviar === true;
  const previa = await ultimaEntrega(boleto.id, canal.canal);

  if (previa?.estado === "PENDIENTE") {
    throw new ApiError("CONFLICT", "Hay un envío en curso para este boleto.");
  }
  // Ya salió: sin "Reenviar" no se vuelve a llamar al proveedor.
  if (
    previa &&
    (previa.estado === "ENVIADO" || previa.estado === "ENTREGADO") &&
    !reenviar
  ) {
    return ok({ ...previa, reenviado: false });
  }

  const clave = `boleto-${boleto.id}-${await siguienteClaveIdempotencia(
    boleto.id,
    canal.canal
  )}`;
  const empresa = await empresaDeTenant(perfil.tenant_id);

  let entrega: Entrega;
  try {
    // La fila `PENDIENTE` va antes del proveedor: un fallo deja rastro visible.
    entrega = await crearEntrega({
      tenant_id: perfil.tenant_id,
      boleto_id: boleto.id,
      canal: canal.canal,
      destinatario,
      idempotency_key: clave,
      proveedor: "KAPSO",
      intentos: await intentosDeClave(boleto.id, canal.canal, clave),
    });
  } catch (error) {
    // El índice parcial de la tabla: un envío en vuelo por boleto y canal.
    if ((error as { code?: string } | null)?.code === "23505") {
      throw new ApiError("CONFLICT", "Hay un envío en curso para este boleto.");
    }
    throw error;
  }

  const resultado = await canal.enviar({
    boleto,
    empresa,
    destinatario,
    idempotencyKey: clave,
    entrega,
  });

  const fila = await actualizarEntrega(entrega.id, {
    estado: resultado.estado,
    proveedor_mensaje_id: resultado.proveedorMensajeId,
    error_codigo: resultado.errorCodigo,
    ultimo_error: resultado.ultimoError,
    enviado_at:
      resultado.estado === "ENVIADO" ? new Date().toISOString() : null,
  });

  if (fila.estado !== "ENVIADO") throw aApiErrorWhatsapp(fila);
  return ok({ ...fila, reenviado });
}

/** Temporal: el PDF del boleto por HTTP, para revisarlo sin WhatsApp. */
async function pdfBoleto(request: Request, boletoId: number) {
  const perfil = await caller(request);
  const boleto = await boletoDeTenant(boletoId, perfil.tenant_id);
  if (!boleto) throw new ApiError("NOT_FOUND", "El boleto no existe.");

  const empresa = await empresaDeTenant(perfil.tenant_id);

  return new Response(new Uint8Array(ticketPdf(boleto, empresa)), {
    status: 200,
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${nombreArchivo(boleto)}"`,
    },
  });
}

async function canalesDe(request: Request) {
  const perfil = await caller(request);
  // WhatsApp está habilitado por empresa: el número y su reputación son únicos.
  const configuracion = await configuracionWhatsapp(perfil.tenant_id);

  return ok(
    canalesConfigurados().filter(
      (canal) => canal !== "WHATSAPP" || Boolean(configuracion?.activo)
    )
  );
}

export async function entregas(
  request: Request,
  segments: string[]
): Promise<Response> {
  // El webhook de Kapso es público (no hay sesión): lo autentica la firma HMAC.
  if (segments[0] === "webhooks" && segments[1] === "kapso") {
    if (request.method !== "POST") {
      return fail("NOT_FOUND", "Ruta no encontrada");
    }
    return await webhookKapso(request);
  }

  if (segments[0] === "canales" && request.method === "GET") {
    return await canalesDe(request);
  }

  if (segments[0] === "boletos" && segments[1]) {
    const boletoId = idDe(segments[1]);

    if (segments.length === 2 && request.method === "GET") {
      return await historialBoleto(request, boletoId);
    }

    if (segments[2] === "email" && request.method === "POST") {
      return await envioBoletoEmail(request, boletoId);
    }

    if (segments[2] === "whatsapp" && request.method === "POST") {
      return await envioBoletoWhatsapp(request, boletoId);
    }

    if (segments[2] === "pdf" && request.method === "GET") {
      return await pdfBoleto(request, boletoId);
    }
  }

  return fail("NOT_FOUND", "Ruta no encontrada");
}
