import { ApiError, caller, requireAdmin, type AppErrorCode } from "../auth";

import {
  ajustesDeEmpresa,
  boletoDeTenant,
  comprobanteDeBoleto,
  credencialesDeEmpresa,
  guardarAjustes,
  guardarComprobante,
  guardarCredenciales,
  type AjustesInput,
  type Boleto,
} from "./db";
import {
  cuerpoComprobante,
  cuerpoConsulta,
  enviar,
  NubefactError,
  type Respuesta,
} from "./nubefact";

/**
 * Endpoints de facturación electrónica.
 *
 * `GET  /api/facturacion/configuracion`  — cualquier usuario de la empresa
 * `PUT  /api/facturacion/configuracion`  — ADMIN/OWNER
 * `POST /api/facturacion/boletos/:id`    — emite (o devuelve) el comprobante
 */
const STATUS: Record<AppErrorCode, number> = {
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  VALIDATION: 422,
  UNKNOWN: 500,
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

const ok = (response: unknown) => json({ status: "success", response });

const fail = (code: AppErrorCode, message: string) =>
  json({ code, message }, STATUS[code]);

type Payload = {
  entorno?: string;
  ruc?: string;
  razon_social?: string;
  nombre_comercial?: string;
  direccion?: string;
  ubigeo?: string;
  emitir_automaticamente?: boolean;
  activo?: boolean;
  ruta_api?: string;
  token_api?: string;
};

async function configuracionDeEmpresa(request: Request) {
  const perfil = await caller(request);
  const ajustes = await ajustesDeEmpresa(perfil.tenant_id);
  const credenciales = await credencialesDeEmpresa(perfil.tenant_id);

  if (!ajustes) return ok(null);
  return ok({ ...ajustes, token_configurado: Boolean(credenciales) });
}

async function guardarConfiguracion(request: Request) {
  const perfil = await requireAdmin(request);
  const payload = (await request.json().catch(() => null)) as Payload | null;

  if (!payload) throw new ApiError("VALIDATION", "Faltan los datos enviados.");
  if (!/^\d{11}$/.test(payload.ruc ?? "")) {
    throw new ApiError("VALIDATION", "El RUC debe tener 11 dígitos.");
  }
  if (!/^\d{6}$/.test(payload.ubigeo ?? "")) {
    throw new ApiError("VALIDATION", "El ubigeo debe tener 6 dígitos.");
  }

  const ruta = (payload.ruta_api ?? "").trim();
  const token = (payload.token_api ?? "").trim();
  const guardadas = await credencialesDeEmpresa(perfil.tenant_id);

  if (Boolean(ruta) !== Boolean(token)) {
    throw new ApiError(
      "VALIDATION",
      "Completa la ruta y el token, o deja los dos vacíos."
    );
  }
  if (!guardadas && !ruta) {
    throw new ApiError(
      "VALIDATION",
      "Ingresa la ruta y el token de Nubefact."
    );
  }

  const ajustes: AjustesInput = {
    entorno: payload.entorno === "PRUEBA" ? "PRUEBA" : "PRODUCCION",
    ruc: payload.ruc ?? "",
    razon_social: payload.razon_social ?? "",
    nombre_comercial: payload.nombre_comercial ?? null,
    direccion: payload.direccion ?? "",
    ubigeo: payload.ubigeo ?? "",
    emitir_automaticamente: payload.emitir_automaticamente ?? true,
    activo: payload.activo ?? false,
  };

  const fila = await guardarAjustes(perfil.tenant_id, ajustes);
  if (ruta && token) {
    await guardarCredenciales(perfil.tenant_id, {
      ruta_api: ruta,
      token_api: token,
    });
  }

  return ok({
    ...fila,
    token_configurado: Boolean(guardadas) || Boolean(ruta),
  });
}

/** Campos que identifican el comprobante en Nubefact y en nuestra tabla. */
const base = (perfil: { tenant_id: number }, boleto: Boleto) => ({
  tenant_id: perfil.tenant_id,
  sede_id: boleto.sede_id,
  boleto_id: boleto.id,
  tipo: "BOLETA",
  serie: boleto.serie,
  numero: boleto.numero,
  cliente_tipo_doc: "1",
  cliente_num_doc: boleto.pasajero_dni,
  cliente_denominacion: `${boleto.pasajero_apellidos}, ${boleto.pasajero_nombres}`,
  total: boleto.precio,
  codigo_unico: `boleto-${boleto.id}`,
});

const deRespuesta = (respuesta: Respuesta, intentos: number) => ({
  estado: respuesta.aceptada_por_sunat ? "ACEPTADO" : "OBSERVADO",
  sunat_responsecode: respuesta.sunat_responsecode ?? null,
  sunat_description: respuesta.sunat_description ?? null,
  enlace: respuesta.enlace ?? null,
  enlace_pdf: respuesta.enlace_del_pdf ?? null,
  enlace_xml: respuesta.enlace_del_xml ?? null,
  enlace_cdr: respuesta.enlace_del_cdr ?? null,
  cadena_qr: respuesta.cadena_para_codigo_qr ?? null,
  codigo_hash: respuesta.codigo_hash ?? null,
  intentos,
  ultimo_error: null,
  emitido_at: new Date().toISOString(),
});

async function emitir(perfil: { tenant_id: number }, boletoId: number) {
  const boleto = await boletoDeTenant(boletoId, perfil.tenant_id);
  if (!boleto) throw new ApiError("NOT_FOUND", "El boleto no existe.");
  if (boleto.estado !== "PAGADO") {
    throw new ApiError(
      "VALIDATION",
      "Sólo se emite el comprobante de un boleto pagado."
    );
  }

  const previo = await comprobanteDeBoleto(boleto.id, perfil.tenant_id);
  if (previo?.estado === "ACEPTADO") return previo;

  const ajustes = await ajustesDeEmpresa(perfil.tenant_id);
  if (!ajustes?.activo) {
    throw new ApiError(
      "CONFLICT",
      "La empresa no tiene facturación electrónica configurada."
    );
  }

  const secretos = await credencialesDeEmpresa(perfil.tenant_id);
  if (!secretos) {
    throw new ApiError("CONFLICT", "Faltan las credenciales del proveedor.");
  }

  const fila = base(perfil, boleto);
  const comprobante = {
    tipo: (previo?.tipo ?? fila.tipo) as "BOLETA" | "FACTURA",
    serie: previo?.serie ?? fila.serie,
    numero: previo?.numero ?? fila.numero,
    clienteTipoDoc: fila.cliente_tipo_doc,
    clienteNumDoc: fila.cliente_num_doc,
    clienteDenominacion: fila.cliente_denominacion,
    total: fila.total,
    fechaDeEmision: boleto.fecha_registro,
    descripcion:
      `Transporte de pasajeros ${boleto.viajes.ruta.ciudad_origen} - ` +
      `${boleto.viajes.ruta.ciudad_destino}, asiento ${boleto.asiento}`,
    codigoUnico: previo?.codigo_unico ?? fila.codigo_unico,
  };

  const intentos = (previo?.intentos ?? 0) + 1;

  try {
    const respuesta = await enviar(secretos, cuerpoComprobante(comprobante));
    return await guardarComprobante(previo, {
      ...fila,
      ...deRespuesta(respuesta, intentos),
    });
  } catch (error) {
    if (error instanceof NubefactError && error.codigo === 23) {
      // Un intento anterior sí llegó a SUNAT: se consulta en vez de emitir otra vez.
      const respuesta = await enviar(secretos, cuerpoConsulta(comprobante));
      return await guardarComprobante(previo, {
        ...fila,
        ...deRespuesta(respuesta, intentos),
      });
    }

    if (error instanceof NubefactError) {
      await guardarComprobante(previo, {
        ...fila,
        estado: error.reintentable ? "PENDIENTE" : "RECHAZADO",
        ultimo_error: error.message,
        intentos,
      });

      throw new ApiError(
        error.reintentable ? "UNKNOWN" : "VALIDATION",
        error.message
      );
    }

    throw error;
  }
}

export async function facturacion(
  request: Request,
  segments: string[]
): Promise<Response> {
  try {
    if (segments[0] === "configuracion" && request.method === "GET") {
      return await configuracionDeEmpresa(request);
    }

    if (segments[0] === "configuracion" && request.method === "PUT") {
      return await guardarConfiguracion(request);
    }

    if (segments[0] === "boletos" && segments[1]) {
      if (request.method !== "POST") {
        return fail("NOT_FOUND", "Ruta no encontrada");
      }

      const boletoId = Number(segments[1]);
      if (!Number.isInteger(boletoId) || boletoId <= 0) {
        return fail("VALIDATION", "El id del boleto no es válido.");
      }

      const perfil = await caller(request);
      return ok(await emitir(perfil, boletoId));
    }

    return fail("NOT_FOUND", "Ruta no encontrada");
  } catch (error) {
    if (error instanceof ApiError) return fail(error.code, error.message);
    return fail("UNKNOWN", "Ocurrió un error inesperado.");
  }
}
