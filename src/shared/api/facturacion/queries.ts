import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { qk } from "@/lib/supabase/keys";

import {
  emitirComprobanteBoleto,
  fetchConfiguracionFacturacion,
  putConfiguracionFacturacion,
} from "./db";
import {
  emitidoComprobante,
  guardadaConfiguracion,
  toConfiguracion,
} from "./services";
import type { ConfiguracionFacturacionInput } from "./types";

export function useConfiguracionFacturacion() {
  return useQuery({
    queryKey: qk.facturacion.configuracion,
    queryFn: async () => toConfiguracion(await fetchConfiguracionFacturacion()),
  });
}

export function useGuardarConfiguracionFacturacion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: ConfiguracionFacturacionInput) =>
      guardadaConfiguracion(await putConfiguracionFacturacion(input)),
    onSuccess: (response) => {
      queryClient.setQueryData(
        qk.facturacion.configuracion,
        response.configuracion
      );
    },
  });
}

/**
 * Emisión del comprobante de un boleto ya vendido.
 *
 * No bloquea la venta: si el proveedor falla, el comprobante queda pendiente y
 * se puede reintentar desde la tabla de boletos.
 */
export function useEmitirComprobante() {
  return useMutation({
    mutationFn: async ({ boletoId }: { boletoId: number }) =>
      emitidoComprobante(await emitirComprobanteBoleto(boletoId)),
  });
}
