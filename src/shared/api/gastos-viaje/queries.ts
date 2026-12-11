import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { qk } from "@/lib/supabase/keys";

import {
  deleteGasto,
  fetchGastosPorViaje,
  insertGasto,
  updateGasto,
} from "./db";
import { shapeGastos } from "./services";
import type { GastoInsert, GastoUpdate } from "./types";

/** Lista de gastos de un viaje. */
export function useGastosPorViaje(
  viajeId: number,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: qk.viajes.gastos(viajeId),
    queryFn: async () => shapeGastos(await fetchGastosPorViaje(viajeId)),
    enabled: (options?.enabled ?? true) && Boolean(viajeId),
  });
}

const useInvalidateGastos = (viajeId: number) => {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: qk.viajes.gastos(viajeId) });
    queryClient.invalidateQueries({ queryKey: qk.viajes.all });
    queryClient.invalidateQueries({ queryKey: qk.dashboard.kpisSemanales });
  };
};

/** Crea un gasto para el viaje indicado. */
export function useCreateGasto(viajeId: number) {
  const invalidate = useInvalidateGastos(viajeId);

  return useMutation({
    mutationFn: async (input: Omit<GastoInsert, "viaje_id">) => {
      const id = await insertGasto({ ...input, viaje_id: viajeId });
      return { id, ...input };
    },
    onSuccess: invalidate,
  });
}

/** Edita un gasto existente. */
export function useUpdateGasto(viajeId: number) {
  const invalidate = useInvalidateGastos(viajeId);

  return useMutation({
    mutationFn: async ({ id, ...input }: GastoUpdate & { id: number }) => {
      await updateGasto(id, input);
    },
    onSuccess: invalidate,
  });
}

/** Elimina un gasto con confirmación manejada por el componente. */
export function useDeleteGasto(viajeId: number) {
  const invalidate = useInvalidateGastos(viajeId);

  return useMutation({
    mutationFn: async ({ id }: { id: number }) => {
      await deleteGasto(id);
    },
    onSuccess: invalidate,
  });
}
