/** Tipos de la capa de exportes (cliente). */

export type TipoReporte = "manifiesto" | "boletos" | "periodo";
export type FormatoReporte = "pdf" | "xlsx";

export type SolicitudDescarga = {
  tipo: TipoReporte;
  formato: FormatoReporte;
  viajeId?: number;
  desde?: string;
  hasta?: string;
};

export type ResultadoDescarga = {
  blob: Blob;
  filename: string;
};
