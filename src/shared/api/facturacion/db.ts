import { apiAuth, type ApiOk } from "@/shared/api/http";

import type { ConfiguracionFacturacionInput } from "./types";

/**
 * Facturación electrónica: todo pasa por el servidor, que es el único que ve el
 * token del proveedor y el que habla con Nubefact en nombre de la empresa.
 */
export type ConfiguracionRow = {
  proveedor: string;
  entorno: string;
  ruc: string;
  razon_social: string;
  nombre_comercial: string | null;
  direccion: string;
  ubigeo: string;
  emitir_automaticamente: boolean;
  activo: boolean;
  token_configurado: boolean;
};

export type ComprobanteRow = {
  id: number;
  serie: string;
  numero: number;
  total: number;
  estado: string;
  sunat_description: string | null;
  enlace_pdf: string | null;
  cadena_qr: string | null;
  intentos: number;
  ultimo_error: string | null;
};

export async function fetchConfiguracionFacturacion() {
  const { response } = await apiAuth<ApiOk<ConfiguracionRow | null>>(
    "GET",
    "/facturacion/configuracion"
  );
  return response;
}

export async function putConfiguracionFacturacion(
  input: ConfiguracionFacturacionInput
) {
  const { response } = await apiAuth<ApiOk<ConfiguracionRow>>(
    "PUT",
    "/facturacion/configuracion",
    input
  );
  return response;
}

/** Idempotente: si el boleto ya tiene comprobante aceptado, lo devuelve. */
export async function emitirComprobanteBoleto(boletoId: number) {
  const { response } = await apiAuth<ApiOk<ComprobanteRow>>(
    "POST",
    `/facturacion/boletos/${boletoId}`
  );
  return response;
}
