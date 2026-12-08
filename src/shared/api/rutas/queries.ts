import { useQuery } from "@tanstack/react-query";

import { qk } from "@/lib/supabase/keys";

import { fetchRutas } from "./db";

/**
 * Reemplaza `api.rutas.getAllRutas.useQuery()`.
 *
 * Misma forma que el procedure: `data` es `Ruta[]` (el router devolvía el arreglo
 * crudo, sin envoltorio), así que el componente no cambia de lógica.
 */
export function useRutas() {
  return useQuery({
    queryKey: qk.rutas.all,
    queryFn: fetchRutas,
  });
}
