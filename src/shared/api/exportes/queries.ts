import { useMutation } from "@tanstack/react-query";
import { useMessageStore } from "@/stores/message-store";
import { AppError } from "@/lib/supabase/errors";

import { descargarReporte } from "./db";
import { mensajeExito } from "./services";
import type { SolicitudDescarga } from "./types";

/**
 * Mutación para descargar un reporte. No es una consulta de cache: es un comando
 * que dispara una descarga de archivo y muestra un mensaje de Ant Design.
 */
export function useDescargarReporte() {
  const openMessage = useMessageStore((state) => state.openMessage);

  return useMutation({
    mutationFn: async (solicitud: SolicitudDescarga) => {
      const { blob, filename } = await descargarReporte(solicitud);

      // Descarga del archivo en el navegador.
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      return { solicitud, filename };
    },
    onSuccess: ({ solicitud }) => {
      openMessage({
        content: mensajeExito(solicitud),
        type: "success",
        duration: 3,
      });
    },
    onError: (error: unknown) => {
      const appError =
        error instanceof AppError
          ? error
          : new AppError("UNKNOWN", "Ocurrió un error inesperado.");
      openMessage({
        content: appError.message,
        type: "error",
        duration: 3,
      });
    },
  });
}
