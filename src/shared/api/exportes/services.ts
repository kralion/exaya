import type { FormatoReporte, SolicitudDescarga, TipoReporte } from "./types";

/** Nombre de archivo ASCII-only y estable para cada reporte. */
export function nombreArchivo(solicitud: SolicitudDescarga): string {
  const ext = solicitud.formato === "pdf" ? "pdf" : "xlsx";

  if (solicitud.tipo === "periodo") {
    const desde = solicitud.desde ?? "periodo";
    const hasta = solicitud.hasta ?? "periodo";
    return `contable-${desde}-${hasta}.${ext}`;
  }

  if (!solicitud.viajeId) {
    return `reporte-${solicitud.tipo}.${ext}`;
  }

  return `${solicitud.tipo}-viaje-${solicitud.viajeId}.${ext}`;
}

/** Mensaje de confirmación para mostrar tras la descarga. */
export function mensajeExito(solicitud: SolicitudDescarga): string {
  if (solicitud.tipo === "periodo") {
    return `Cierre del contador descargado (${solicitud.formato.toUpperCase()}).`;
  }
  return `${solicitud.tipo} del viaje ${
    solicitud.viajeId
  } descargado (${solicitud.formato.toUpperCase()}).`;
}

/** Construye una solicitud de descarga de manifiesto de un viaje. */
export function solicitudManifiesto(
  viajeId: number,
  formato: FormatoReporte
): SolicitudDescarga {
  return { tipo: "manifiesto", formato, viajeId };
}

/** Construye una solicitud de descarga de boletos de un viaje. */
export function solicitudBoletos(
  viajeId: number,
  formato: FormatoReporte
): SolicitudDescarga {
  return { tipo: "boletos", formato, viajeId };
}

/** Construye una solicitud de descarga de cierre de periodo. */
export function solicitudPeriodo(
  formato: FormatoReporte,
  desde?: string,
  hasta?: string
): SolicitudDescarga {
  return { tipo: "periodo", formato, desde, hasta };
}
