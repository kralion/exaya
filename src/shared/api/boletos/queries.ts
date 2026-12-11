import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { qk } from "@/lib/supabase/keys";
import { apiGet, type ApiOk } from "@/shared/api/http";

import {
  fetchBoletoById,
  fetchBoletos,
  fetchBoletosPorViaje,
  fetchBoletosPorViajeId,
  fetchFechasUltimos6Meses,
  fetchMisBoletos,
  insertBoleto,
  patchBoleto,
  anularBoleto,
} from "./db";
import {
  createdBoleto,
  shapeBoleto,
  shapeBoletos,
  shapeBoletosPorViaje,
  shapeBoletosPorViajeId,
  shapeConteoUltimos6Meses,
  updatedBoleto,
  anuladoBoleto,
} from "./services";
import type { BoletoInput } from "./types";

export function useBoletos() {
  return useQuery({
    queryKey: qk.boletos.all,
    queryFn: async () => shapeBoletos(await fetchBoletos()),
  });
}

export function useBoleto(id: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: qk.boletos.detail(id),
    queryFn: async () => shapeBoleto(await fetchBoletoById(id)),
    enabled: (options?.enabled ?? true) && Boolean(id),
  });
}

export function useBoletosPorViaje(
  viajeId: number,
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
  viajeId: number,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: qk.boletos.porViaje(viajeId),
    queryFn: async () =>
      shapeBoletosPorViajeId(await fetchBoletosPorViajeId(viajeId)),
    enabled: (options?.enabled ?? true) && Boolean(viajeId),
  });
}

export function useMisBoletos(viajeId: number, usuarioId: number) {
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
    mutationFn: async ({ id, ...input }: BoletoInput & { id: number }) => {
      await patchBoleto(id, input);
      return updatedBoleto();
    },
    onSuccess: invalidate,
  });
}

export function useAnularBoleto() {
  const invalidate = useInvalidateBoletos();

  return useMutation({
    mutationFn: async ({ id }: { id: number }) => {
      await anularBoleto(id);
      return anuladoBoleto();
    },
    onSuccess: invalidate,
  });
}

/**
 * Asientos de un viaje por estado, para el mapa de asientos.
 * Reemplaza `boletos.getBoletosByStatusAndViajeId`.
 */
export function useAsientosOcupados(
  viajeId: number,
  estado: "PAGADO" | "RESERVADO" | "DISPONIBLE",
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: qk.boletos.asientos(viajeId, estado),
    queryFn: () =>
      apiGet<ApiOk<{ id: number; asiento: number; estado: string }[]>>(
        "/boletos/asientos",
        { viajeId: String(viajeId), estado }
      ),
    enabled: (options?.enabled ?? true) && Boolean(viajeId),
  });
}

/** Registro de un boleto desde la app: va por PostgREST con la sesión. */
export function useCreateBoleto() {
  const invalidate = useInvalidateBoletos();

  return useMutation({
    mutationFn: async (input: BoletoInput) => {
      const boleto = await insertBoleto(input);
      // El id lo necesita la emisión del comprobante; el mensaje, la UI.
      return { ...createdBoleto(), id: boleto.id };
    },
    onSuccess: invalidate,
  });
}
