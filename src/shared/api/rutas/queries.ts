import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { qk } from "@/lib/supabase/keys";

import {
  fetchRutas,
  fetchRutaById,
  insertRuta,
  patchRuta,
  removeRuta,
} from "./db";
import { apiDone } from "@/lib/supabase/shapes";
import type { RutaInput } from "./types";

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

export function useRuta(id: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: qk.rutas.detail(id),
    queryFn: async () => {
      const ruta = await fetchRutaById(id);
      return { response: ruta };
    },
    enabled: (options?.enabled ?? true) && Boolean(id),
  });
}

const useInvalidateRutas = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: qk.rutas.all });
};

export function useCreateRuta() {
  const invalidate = useInvalidateRutas();
  return useMutation({
    mutationFn: async (input: RutaInput) => {
      await insertRuta(input);
      return apiDone("Ruta creada");
    },
    onSuccess: invalidate,
  });
}

export function useUpdateRuta() {
  const invalidate = useInvalidateRutas();
  return useMutation({
    mutationFn: async ({ id, ...input }: RutaInput & { id: number }) => {
      await patchRuta(id, input);
      return apiDone("Ruta actualizada");
    },
    onSuccess: invalidate,
  });
}

export function useDeleteRuta() {
  const invalidate = useInvalidateRutas();
  return useMutation({
    mutationFn: async ({ id }: { id: number }) => {
      await removeRuta(id);
      return apiDone("Ruta eliminada");
    },
    onSuccess: invalidate,
  });
}
