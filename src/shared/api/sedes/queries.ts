import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { qk } from "@/lib/supabase/keys";

import { ajustarContador, fetchSedeById, fetchSedes } from "./db";
import { contadorAjustado, shapeSede, shapeSedes } from "./services";
import type { AjusteContador } from "./types";

/**
 * Reemplaza `api.sedes.*` para las pantallas autenticadas.
 *
 * `getAllSedes` sigue en tRPC **solo** para `/registro`: esa pantalla lista sedes sin
 * sesión y la Data API no tiene (ni debe tener) `SELECT` para `anon`. Cuando la
 * superficie pública se resuelva con server functions (§7 del plan), ese consumidor
 * también migra y el router desaparece.
 */
export function useSedes(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: qk.sedes.all,
    queryFn: async () => shapeSedes(await fetchSedes()),
    enabled: options?.enabled ?? true,
  });
}

export function useSede(id: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: qk.sedes.detail(id),
    queryFn: async () => shapeSede(await fetchSedeById(id)),
    enabled: (options?.enabled ?? true) && Boolean(id),
  });
}

/**
 * Reemplaza los 4 procedures de contadores (`increment*`/`decrease*`). Los dos de
 * facturas no los usa nadie: aquí no existen y se borran con el router.
 */
export function useAjustarContadorSede() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: AjusteContador) => {
      await ajustarContador(input);
      return contadorAjustado();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: qk.sedes.all }),
  });
}
