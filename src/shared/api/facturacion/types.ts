/**
 * Facturación electrónica por empresa (multi-tenant).
 *
 * El token del proveedor no viaja al navegador: el servidor lo guarda en
 * `empresa_facturacion_secreto` y sólo devuelve `tokenConfigurado`.
 */
export type Entorno = "PRUEBA" | "PRODUCCION";

export type ConfiguracionFacturacion = {
  proveedor: string;
  entorno: Entorno;
  ruc: string;
  razonSocial: string;
  nombreComercial: string | null;
  direccion: string;
  ubigeo: string;
  emitirAutomaticamente: boolean;
  activo: boolean;
  tokenConfigurado: boolean;
};

export type ConfiguracionFacturacionInput = {
  entorno: Entorno;
  ruc: string;
  razonSocial: string;
  nombreComercial?: string;
  direccion: string;
  ubigeo: string;
  emitirAutomaticamente: boolean;
  activo: boolean;
  /** Ruta y token vacíos conservan las credenciales guardadas. */
  rutaApi?: string;
  tokenApi?: string;
};

export type ComprobanteEstado =
  | "PENDIENTE"
  | "ACEPTADO"
  | "OBSERVADO"
  | "RECHAZADO"
  | "ANULADO";

export type ComprobanteEmitido = {
  id: number;
  serie: string;
  numero: number;
  total: number;
  estado: ComprobanteEstado;
  sunatDescripcion: string | null;
  enlacePdf: string | null;
  cadenaQr: string | null;
  intentos: number;
  ultimoError: string | null;
};
