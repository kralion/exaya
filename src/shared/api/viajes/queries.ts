import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { AppError } from "@/lib/supabase/errors";
import { toWallClock } from "@/lib/supabase/dates";
import { qk } from "@/lib/supabase/keys";
import { useAuthStore } from "@/stores/auth";
import { esAdministrador } from "@/lib/auth/roles";
import { apiGet, type ApiOk } from "@/shared/api/http";
import type { ViajePublicoApi } from "./types";

import {
  contarDependenciasDelViaje,
  fetchViajeCompleto,
  fetchViajes,
  fetchViajesPorFechaCompleto,
  findViajeDuplicado,
  insertViaje,
  linkConductores,
  patchViaje,
  removeViaje,
} from "./db";
import {
  createdViaje,
  deletedViaje,
  shapeViajeCompleto,
  shapeViajesPage,
  updatedViaje,
  shapeViajesPorFechaCompleto,
} from "./services";
import type { ViajeInput, ViajePage } from "./types";

/** Mismos defaults que tenía el router cuando no se le pasaba paginación. */
const DEFAULT_PAGE = { page: 1, pageSize: 1000 };

export function useViajes(params?: Partial<ViajePage>) {
  const page: ViajePage = {
    page: params?.page ?? DEFAULT_PAGE.page,
    pageSize: params?.pageSize ?? DEFAULT_PAGE.pageSize,
    search: params?.search,
  };

  return useQuery({
    queryKey: qk.viajes.page(page),
    queryFn: async () => shapeViajesPage(await fetchViajes(page)),
  });
}

const useInvalidateViajes = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: qk.viajes.all });
};

/** Detalle completo para manifiesto y formulario de edición. */
export function useViajeCompleto(id: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: qk.viajes.detail(id),
    queryFn: async () => shapeViajeCompleto(await fetchViajeCompleto(id)),
    enabled: (options?.enabled ?? true) && Boolean(id),
  });
}

/** Programación del día con pasajeros y encomiendas (dashboard). */
export function useViajesPorFechaCompleto(date: string) {
  return useQuery({
    queryKey: qk.viajes.dia(date),
    queryFn: async () =>
      shapeViajesPorFechaCompleto(await fetchViajesPorFechaCompleto(date)),
    enabled: Boolean(date),
  });
}

type ViajeFormInput = Omit<ViajeInput, "salida"> & { salida: Date | string };

const normalize = (input: ViajeFormInput): ViajeInput => ({
  ...input,
  // Hora de pared: `toISOString()` desplazaría el viaje 5 h (ver lib/supabase/dates).
  salida: toWallClock(input.salida),
});

export function useCreateViaje() {
  const invalidate = useInvalidateViajes();

  return useMutation({
    mutationFn: async (input: ViajeFormInput) => {
      const viaje = normalize(input);

      const duplicado = await findViajeDuplicado(viaje);
      if (duplicado) {
        throw new AppError(
          "CONFLICT",
          "Ya existe el viaje, actualice la página"
        );
      }

      const id = await insertViaje(viaje);
      await linkConductores(id, viaje.conductores);
      return createdViaje();
    },
    onSuccess: invalidate,
  });
}

export function useUpdateViaje() {
  const invalidate = useInvalidateViajes();

  return useMutation({
    mutationFn: async ({ id, ...input }: ViajeFormInput & { id: string }) => {
      const viaje = normalize(input);

      await patchViaje(id, {
        usuarioId: viaje.usuarioId,
        busId: viaje.busId,
        rutaId: viaje.rutaId,
        salida: viaje.salida,
        estado: viaje.estado,
        tarifaGeneral: viaje.tarifaGeneral,
        tarifas: viaje.tarifas,
      });
      await linkConductores(id, viaje.conductores);
      return updatedViaje();
    },
    onSuccess: invalidate,
  });
}

export function useDeleteViaje() {
  const invalidate = useInvalidateViajes();

  return useMutation({
    mutationFn: async ({ id }: { id: string }) => {
      // El router viejo exigía ADMIN; RLS no distingue roles, así que el guard se queda
      // en el cliente hasta que la base tenga la policy por rol (§5.1).
      if (!esAdministrador(useAuthStore.getState().user?.rol)) {
        throw new AppError(
          "FORBIDDEN",
          "No tienes permisos para realizar esta acción"
        );
      }

      const { encomiendas, boletos } = await contarDependenciasDelViaje(id);

      if (encomiendas > 0) {
        throw new AppError(
          "VALIDATION",
          "Error, este viaje contiene encomiendas"
        );
      }
      if (boletos > 0) {
        throw new AppError("VALIDATION", "Error, este viaje contiene boletos");
      }

      await removeViaje(id);
      return deletedViaje();
    },
    onSuccess: invalidate,
  });
}

/**
 * Viaje público para el mapa de asientos (`/boletos`, `/boletos/viaje/$viajeId`).
 *
 * Sin sesión: `anon` no tiene grants en `public`, así que va por
 * `/api/shared/viaje/:id` (Netlify Function con service role) y no por PostgREST.
 * El calendario del día ya no se expone sin sesión: `/pasajes` usa
 * `useViajesPorFechaCompleto`, que va por PostgREST y RLS lo acota a la empresa.
 */
export function useViajePublico(id: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: qk.viajes.publico(id),
    queryFn: () =>
      apiGet<ApiOk<ViajePublicoApi | null>>(
        `/shared/viaje/${encodeURIComponent(id)}`
      ),
    enabled: (options?.enabled ?? true) && Boolean(id),
  });
}
