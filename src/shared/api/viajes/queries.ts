import dayjs from "dayjs";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { AppError } from "@/lib/supabase/errors";
import { toWallClock } from "@/lib/supabase/dates";
import { qk } from "@/lib/supabase/keys";
import { useAuthStore } from "@/stores/auth";
import { esAdministrador } from "@/lib/auth/roles";
import { apiGet, type ApiOk } from "@/shared/api/http";
import type { Database } from "@/types/public.types";
import type { ViajePublicoApi } from "./types";

import {
  contarDependenciasDelViaje,
  fetchViajeCompleto,
  fetchViajes,
  fetchViajesPorFechaCompleto,
  findViajeDuplicado,
  insertViaje,
  linkConductores,
  marcarCancelado,
  marcarCompletado,
  marcarSalidaReal,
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
import type { ContablePage, ViajeInput } from "./types";

/** Rango por defecto: mes actual completo. */
const defaultContablePage = (): ContablePage => {
  const now = dayjs();
  return {
    desde: now.startOf("month").format("YYYY-MM-DD"),
    hasta: now.endOf("month").format("YYYY-MM-DD"),
  };
};

export function useViajes(params?: Partial<ContablePage>) {
  const page: ContablePage = {
    ...defaultContablePage(),
    ruta_id: params?.ruta_id ?? null,
    bus_id: params?.bus_id ?? null,
    search: params?.search ?? null,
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
export function useViajeCompleto(id: number, options?: { enabled?: boolean }) {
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

type ViajeFormInput = Omit<ViajeInput, "salida" | "estado"> & {
  salida: Date | string;
  /** Solo se envía en alta. En edición no se fuerza para no reactivar viajes cancelados. */
  estado?: ViajeInput["estado"];
};

const normalize = (input: ViajeFormInput) => ({
  ...input,
  // `estado` solo se envía en alta; en edición se omite del patch (ver useUpdateViaje).
  estado: input.estado ?? "DISPONIBLE",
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
    mutationFn: async ({ id, ...input }: ViajeFormInput & { id: number }) => {
      const viaje = normalize(input);

      const { conductores, estado, ...patch } = viaje;
      await patchViaje(id, patch);
      await linkConductores(id, conductores);
      return updatedViaje();
    },
    onSuccess: invalidate,
  });
}

export function useDeleteViaje() {
  const invalidate = useInvalidateViajes();

  return useMutation({
    mutationFn: async ({ id }: { id: number }) => {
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

/** Registra o corrige la salida real de un viaje. */
export function useMarcarSalidaReal() {
  const invalidate = useInvalidateViajes();

  return useMutation({
    mutationFn: async ({ id, salidaReal }: { id: number; salidaReal: Date | string | null }) => {
      await marcarSalidaReal(id, salidaReal);
    },
    onSuccess: invalidate,
  });
}

/** Marca o desmarca un viaje como completado. */
export function useMarcarCompletado() {
  const invalidate = useInvalidateViajes();

  return useMutation({
    mutationFn: async ({ id, completadoAt }: { id: number; completadoAt: Date | string | null }) => {
      await marcarCompletado(id, completadoAt);
    },
    onSuccess: invalidate,
  });
}

/** Cancela o reactiva un viaje. */
export function useMarcarCancelado() {
  const invalidate = useInvalidateViajes();

  return useMutation({
    mutationFn: async ({ id, estado }: { id: number; estado: Database["public"]["Enums"]["ViajeEstado"] }) => {
      await marcarCancelado(id, estado);
    },
    onSuccess: invalidate,
  });
}

/**
 * Viaje para el mapa de asientos, en `/api/shared/viaje/:id`.
 *
 * Endpoint de sólo lectura: sirve la proyección reducida del viaje con sus
 * boletos, sin datos de pasajeros. Lo usan el mapa de asientos y `Mis Boletos`,
 * ya dentro de la app.
 */
export function useViajePublico(id: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: qk.viajes.publico(id),
    queryFn: () =>
      apiGet<ApiOk<ViajePublicoApi | null>>(
        `/shared/viaje/${encodeURIComponent(id)}`
      ),
    enabled: (options?.enabled ?? true) && Boolean(id),
  });
}
