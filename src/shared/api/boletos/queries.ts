import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { qk } from "@/lib/supabase/keys";
import { apiGet, apiPost, type ApiOk } from "@/shared/api/http";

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
    queryFn: async () =>
      shapeBoletosPorViaje(await fetchBoletosPorViaje(viajeId)),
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
    queryFn: async () =>
      shapeConteoUltimos6Meses(await fetchFechasUltimos6Meses()),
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

/**
 * Asientos de un viaje por estado, para el mapa de asientos sin sesión.
 * Reemplaza `boletos.getBoletosByStatusAndViajeId`.
 */
export function useAsientosOcupados(
  viajeId: string,
  estado: "PAGADO" | "RESERVADO" | "DISPONIBLE",
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: qk.boletos.asientos(viajeId, estado),
    queryFn: () =>
      apiGet<ApiOk<{ id: string; asiento: number; estado: string }[]>>(
        "/boletos/asientos",
        { viajeId, estado }
      ),
    enabled: (options?.enabled ?? true) && Boolean(viajeId),
  });
}

/** Compra anónima: reemplaza `boletos.createBoleto`. */
export function useCrearBoletoPublico() {
  const invalidate = useInvalidateBoletos();

  return useMutation({
    // El endpoint devuelve `{ status, response }`; el consumidor esperaba el cuerpo
    // interno (`{ status, message }`), así que se desenvuelve aquí una sola vez.
    mutationFn: async (input: BoletoInput) =>
      (
        await apiPost<ApiOk<{ status: string; message: string }>>(
          "/boletos",
          input
        )
      ).response,
    onSuccess: invalidate,
  });
}
