import { apiDone, apiOk } from "@/lib/supabase/shapes";

import type { ComprobanteRow, ConfiguracionRow } from "./db";
import type { ComprobanteEmitido, ConfiguracionFacturacion } from "./types";

/** Configuración sin el token: sólo si está guardado. */
export const toConfiguracion = (
  row: ConfiguracionRow | null
): ConfiguracionFacturacion | null =>
  row
    ? {
        proveedor: row.proveedor,
        entorno: row.entorno === "PRUEBA" ? "PRUEBA" : "PRODUCCION",
        ruc: row.ruc,
        razonSocial: row.razon_social,
        nombreComercial: row.nombre_comercial,
        direccion: row.direccion,
        ubigeo: row.ubigeo,
        emitirAutomaticamente: row.emitir_automaticamente,
        activo: row.activo,
        tokenConfigurado: row.token_configurado,
      }
    : null;

export const toComprobante = (row: ComprobanteRow): ComprobanteEmitido => ({
  id: row.id,
  serie: row.serie,
  numero: row.numero,
  total: row.total,
  estado: row.estado as ComprobanteEmitido["estado"],
  sunatDescripcion: row.sunat_description,
  enlacePdf: row.enlace_pdf,
  cadenaQr: row.cadena_qr,
  intentos: row.intentos,
  ultimoError: row.ultimo_error,
});

const mensajeEstado = (comprobante: ComprobanteEmitido) => {
  const codigo = `${comprobante.serie}-${comprobante.numero}`;
  if (comprobante.estado === "ACEPTADO") {
    return `Comprobante ${codigo} aceptado por SUNAT`;
  }
  if (comprobante.estado === "OBSERVADO") {
    return `Comprobante ${codigo} con observaciones de SUNAT`;
  }
  return `Comprobante ${codigo} rechazado por SUNAT`;
};

export const guardadaConfiguracion = (row: ConfiguracionRow) => ({
  ...apiDone("Configuración de facturación guardada"),
  configuracion: toConfiguracion(row),
});

export const emitidoComprobante = (row: ComprobanteRow) => {
  const comprobante = toComprobante(row);
  return { ...apiOk(comprobante), message: mensajeEstado(comprobante) };
};
