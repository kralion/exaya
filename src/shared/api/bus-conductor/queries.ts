import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { qk } from "@/lib/supabase/keys";
import { apiOk } from "@/lib/supabase/shapes";

import {
  fetchBusById,
  fetchBuses,
  fetchConductorById,
  fetchConductores,
  fetchConductoresPorViaje,
  insertBus,
  insertConductor,
  patchBus,
  patchConductor,
  removeBus,
  removeConductor,
} from "./db";
import {
  createdBus,
  createdConductor,
  deletedBus,
  deletedConductor,
  shapeBus,
  shapeBuses,
  shapeConductor,
  shapeConductores,
  updatedBus,
  updatedConductor,
} from "./services";
import type { BusInput, ConductorInput } from "./types";

/**
 * Hooks que reemplazan `api.buses.*` y `api.conductores.*`.
 *
 * La invalidación vive aquí y no en cada componente: antes cada uno llamaba
 * `utils.buses.getAllBuses.invalidate()`. Ahora cualquier mutación refresca la lista y
 * el detalle que corresponda, sin que el componente lo recuerde.
 */

const useInvalidateBuses = () => {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: qk.buses.all });
};

const useInvalidateConductores = () => {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: qk.conductores.all });
};

// ── Buses ────────────────────────────────────────────────────────────────────

export function useBuses() {
  return useQuery({
    queryKey: qk.buses.all,
    queryFn: async () => shapeBuses(await fetchBuses()),
  });
}

export function useBus(id: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: qk.buses.detail(id),
    queryFn: async () => shapeBus(await fetchBusById(id)),
    enabled: (options?.enabled ?? true) && Boolean(id),
  });
}

export function useCreateBus() {
  const invalidate = useInvalidateBuses();
  return useMutation({
    mutationFn: async (input: BusInput) => {
      await insertBus(input);
      return createdBus();
    },
    onSuccess: invalidate,
  });
}

export function useUpdateBus() {
  const invalidate = useInvalidateBuses();
  return useMutation({
    mutationFn: async ({ id, ...input }: BusInput & { id: string }) => {
      await patchBus(id, input);
      return updatedBus();
    },
    onSuccess: invalidate,
  });
}

export function useDeleteBus() {
  const invalidate = useInvalidateBuses();
  return useMutation({
    mutationFn: async ({ id }: { id: string }) => {
      await removeBus(id);
      return deletedBus();
    },
    onSuccess: invalidate,
  });
}

// ── Conductores ──────────────────────────────────────────────────────────────

export function useConductores() {
  return useQuery({
    queryKey: qk.conductores.all,
    queryFn: async () => shapeConductores(await fetchConductores()),
  });
}

export function useConductor(id: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: qk.conductores.detail(id),
    queryFn: async () => shapeConductor(await fetchConductorById(id)),
    enabled: (options?.enabled ?? true) && Boolean(id),
  });
}

/** Conductores asignados a un viaje (manifiesto). */
export function useConductoresPorViaje(
  viajeId: string,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: qk.conductores.porViaje(viajeId),
    queryFn: async () => apiOk(await fetchConductoresPorViaje(viajeId)),
    enabled: (options?.enabled ?? true) && Boolean(viajeId),
  });
}

export function useCreateConductor() {
  const invalidate = useInvalidateConductores();
  return useMutation({
    mutationFn: async (input: ConductorInput) => {
      await insertConductor(input);
      return createdConductor();
    },
    onSuccess: invalidate,
  });
}

export function useUpdateConductor() {
  const invalidate = useInvalidateConductores();
  return useMutation({
    mutationFn: async ({ id, ...input }: ConductorInput & { id: string }) => {
      await patchConductor(id, input);
      return updatedConductor();
    },
    onSuccess: invalidate,
  });
}

export function useDeleteConductor() {
  const invalidate = useInvalidateConductores();
  return useMutation({
    mutationFn: async ({ id }: { id: string }) => {
      await removeConductor(id);
      return deletedConductor();
    },
    onSuccess: invalidate,
  });
}
