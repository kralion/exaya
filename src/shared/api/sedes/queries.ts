import { useQuery } from "@tanstack/react-query";

import { qk } from "@/lib/supabase/keys";

import { fetchSedeById, fetchSedes } from "./db";
import { shapeSede, shapeSedes } from "./services";

/**
 * Reemplaza `api.sedes.*` para las pantallas autenticadas.
 *
 * El listado público de sedes desapareció con el registro multi-tenant: `/registro` ya no
 * elige una sede existente, crea la primera sede de la empresa nueva en la Edge Function.
 */
export function useSedes(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: qk.sedes.all,
    queryFn: async () => shapeSedes(await fetchSedes()),
    enabled: options?.enabled ?? true,
  });
}

export function useSede(id: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: qk.sedes.detail(id),
    queryFn: async () => shapeSede(await fetchSedeById(id)),
    enabled: (options?.enabled ?? true) && Boolean(id),
  });
}

