import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { qk } from "@/lib/supabase/keys";

import {
  fetchBoletoById,
  fetchBoletos,
  fetchBoletosPorViaje,
  fetchBoletosPorViajeId,
  fetchFechasUltimos6Meses,
  fetchMisBoletos,
  patchBoleto,
  removeBoleto,
} from "./db";
import {
  deletedBoleto,
  shapeBoleto,
  shapeBoletos,
  shapeBoletosPorViaje,
  shapeBoletosPorViajeId,
  shapeConteoUltimos6Meses,
  updatedBoleto,
} from "./services";
import type { BoletoInput } from "./types";

export function useBoletos() {
  return useQuery({
    queryKey: qk.boletos.all,
    queryFn: async () => shapeBoletos(await fetchBoletos()),
  });
}

export function useBoleto(id: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: qk.boletos.detail(id),
    queryFn: async () => shapeBoleto(await fetchBoletoById(id)),
    enabled: (options?.enabled ?? true) && Boolean(id),
  });
}

export function useBoletosPorViaje(
  viajeId: string,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: qk.boletos.porViaje(viajeId),
    queryFn: async () => shapeBoletosPorViaje(await fetchBoletosPorViaje(viajeId)),
    enabled: (options?.enabled ?? true) && Boolean(viajeId),
  });
}

export function useBoletosPorViajeId(
  viajeId: string,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: qk.boletos.porViaje(viajeId),
    queryFn: async () =>
      shapeBoletosPorViajeId(await fetchBoletosPorViajeId(viajeId)),
    enabled: (options?.enabled ?? true) && Boolean(viajeId),
  });
}

export function useMisBoletos(viajeId: string, usuarioId: string) {
  return useQuery({
    queryKey: qk.boletos.mios(viajeId, usuarioId),
    queryFn: async () =>
      shapeBoletosPorViajeId(await fetchMisBoletos(viajeId, usuarioId)),
    enabled: Boolean(viajeId) && Boolean(usuarioId),
  });
}

export function useConteoBoletos6Meses() {
  return useQuery({
    queryKey: qk.boletos.ultimos6Meses,
    queryFn: async () => shapeConteoUltimos6Meses(await fetchFechasUltimos6Meses()),
  });
}

const useInvalidateBoletos = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: qk.boletos.all });
};

export function useUpdateBoleto() {
  const invalidate = useInvalidateBoletos();

  return useMutation({
    mutationFn: async ({ id, ...input }: BoletoInput & { id: string }) => {
      await patchBoleto(id, input);
      return updatedBoleto();
    },
    onSuccess: invalidate,
  });
}

export function useDeleteBoleto() {
  const invalidate = useInvalidateBoletos();

  return useMutation({
    mutationFn: async ({ id }: { id: string }) => {
      await removeBoleto(id);
      return deletedBoleto();
    },
    onSuccess: invalidate,
  });
}
