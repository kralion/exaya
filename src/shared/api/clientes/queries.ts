import { useQuery } from "@tanstack/react-query";

import { qk } from "@/lib/supabase/keys";
import { apiGet } from "@/shared/api/http";

/** Lo que devuelve la consulta de RENIEC a través de `/api/reniec/:dni`. */
export type ReniecApoyo = {
  dni: string;
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno: string;
};

export type ValidacionDni = {
  status: "success" | "error";
  help: string;
  /** Presente sólo cuando `status` es `success`. */
  data?: ReniecApoyo;
};

/**
 * Reemplaza `clientes.validateDni`.
 *
 * El token de RENIEC es un secreto del servidor: el navegador nunca lo ve, y la
 * validación sólo puede pasar por el proxy de `/api/reniec/:dni`.
 */
export function useValidarDni(dni: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: qk.clientes.dni(dni),
    queryFn: () => apiGet<ValidacionDni>(`/reniec/${encodeURIComponent(dni)}`),
    enabled: (options?.enabled ?? true) && Boolean(dni),
    // Un DNI no cambia: no hace falta refrescarlo.
    staleTime: Infinity,
  });
}
