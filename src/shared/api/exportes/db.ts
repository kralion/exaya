import { apiDownload } from "@/shared/api/http";

import type { FormatoReporte, SolicitudDescarga, TipoReporte } from "./types";

/** Ruta del endpoint de exportes para una descarga de viaje. */
function rutaViaje(
  tipo: TipoReporte,
  viajeId: number,
  formato: FormatoReporte
) {
  return `/exportes/viaje/${viajeId}/${tipo}/${formato}`;
}

/** Ruta del endpoint de exportes para un cierre de periodo. */
function rutaPeriodo(formato: FormatoReporte, desde?: string, hasta?: string) {
  const params: Record<string, string> = {};
  if (desde) params.desde = desde;
  if (hasta) params.hasta = hasta;
  return { path: `/exportes/periodo/${formato}`, params };
}

/** Llama al endpoint de descarga y devuelve { blob, filename }. */
export async function descargarReporte(
  solicitud: SolicitudDescarga
): Promise<{ blob: Blob; filename: string }> {
  if (solicitud.tipo === "periodo") {
    const { path, params } = rutaPeriodo(
      solicitud.formato,
      solicitud.desde,
      solicitud.hasta
    );
    return apiDownload(path, params);
  }

  if (!solicitud.viajeId) {
    throw new Error("viajeId es obligatorio para manifiesto y boletos");
  }

  return apiDownload(
    rutaViaje(solicitud.tipo, solicitud.viajeId, solicitud.formato)
  );
}
