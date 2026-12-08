import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { qk } from "@/lib/supabase/keys";
import { apiOk } from "@/lib/supabase/shapes";
import { apiGet, type ApiOk } from "@/shared/api/http";

import {
  fetchEncomiendaById,
  fetchEncomiendas,
  fetchEncomiendasPorFactura,
  fetchEncomiendasPorViaje,
  fetchFechasEncomiendas6Meses,
  insertEncomienda,
  patchEncomienda,
  patchEstadoEncomienda,
  removeEncomienda,
} from "./db";
import {
  createdEncomienda,
  deletedEncomienda,
  shapeConteoEncomiendas6Meses,
  shapeEncomienda,
  shapeEncomiendas,
  shapeEncomiendasPage,
  updatedEncomienda,
  updatedEstadoEncomienda,
} from "./services";
import type { EncomiendaInput, EncomiendaPage } from "./types";
import type { EncomiendaRastreo } from "./types";

/**
 * Rastreo público sin sesión: reemplaza
 * `encomiendas.getEncomiendaByTrackingCode`.
 */
export function useRastreoEncomienda(codigo: string) {
  return useQuery({
    queryKey: qk.encomiendas.rastreo(codigo),
    queryFn: () =>
      apiGet<ApiOk<EncomiendaRastreo | null>>(
        `/encomiendas/rastreo/${encodeURIComponent(codigo)}`
      ),
    enabled: Boolean(codigo),
  });
}

export function useEncomiendas(params: EncomiendaPage) {
  return useQuery({
    queryKey: qk.encomiendas.page(params),
    queryFn: async () => shapeEncomiendasPage(await fetchEncomiendas(params)),
  });
}

/** `factura = false`: boletos de encomienda. */
export function useEncomiendasSinFactura() {
  return useQuery({
    queryKey: [...qk.encomiendas.all, "sinFactura"],
    queryFn: async () =>
      shapeEncomiendas(await fetchEncomiendasPorFactura(false)),
  });
}

/** `factura = true`: comprobantes. */
export function useFacturasEncomiendas() {
  return useQuery({
    queryKey: [...qk.encomiendas.all, "facturas"],
    queryFn: async () =>
      shapeEncomiendas(await fetchEncomiendasPorFactura(true)),
  });
}

export function useEncomienda(id: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: qk.encomiendas.detail(id),
    queryFn: async () => shapeEncomienda(await fetchEncomiendaById(id)),
    enabled: (options?.enabled ?? true) && Boolean(id),
  });
}

/** Encomiendas de un viaje (manifiesto). */
export function useEncomiendasPorViaje(viajeId: string) {
  return useQuery({
    queryKey: [...qk.encomiendas.all, "viaje", viajeId],
    queryFn: async () => apiOk(await fetchEncomiendasPorViaje(viajeId)),
    enabled: Boolean(viajeId),
  });
}

export function useConteoEncomiendas6Meses() {
  return useQuery({
    queryKey: qk.encomiendas.ultimos6Meses,
    queryFn: async () =>
      shapeConteoEncomiendas6Meses(await fetchFechasEncomiendas6Meses()),
  });
}

const useInvalidateEncomiendas = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: qk.encomiendas.all });
};

export function useCreateEncomienda() {
  const invalidate = useInvalidateEncomiendas();

  return useMutation({
    mutationFn: async (input: EncomiendaInput) => {
      await insertEncomienda(input);
      return createdEncomienda();
    },
    onSuccess: invalidate,
  });
}

export function useUpdateEncomienda() {
  const invalidate = useInvalidateEncomiendas();

  return useMutation({
    mutationFn: async ({ id, ...input }: EncomiendaInput & { id: string }) => {
      await patchEncomienda(id, input);
      return updatedEncomienda();
    },
    onSuccess: invalidate,
  });
}

export function useUpdateEstadoEncomienda() {
  const invalidate = useInvalidateEncomiendas();

  return useMutation({
    mutationFn: async (input: { id: string; pagado: boolean }) => {
      await patchEstadoEncomienda(input.id, input.pagado);
      return updatedEstadoEncomienda();
    },
    onSuccess: invalidate,
  });
}

export function useDeleteEncomienda() {
  const invalidate = useInvalidateEncomiendas();

  return useMutation({
    mutationFn: async ({ id }: { id: string }) => {
      await removeEncomienda(id);
      return deletedEncomienda();
    },
    onSuccess: invalidate,
  });
}
