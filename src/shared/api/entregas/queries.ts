import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { qk } from "@/lib/supabase/keys";

import {
  fetchCanalesEntrega,
  fetchEntregasBoleto,
  postEnviarBoletoEmail,
  postEnviarWhatsapp,
} from "./db";
import { enviadoBoleto } from "./services";
import type { EnviarBoletoInput, EnviarWhatsappInput } from "./types";

/** Canales que el servidor tiene configurados: decide qué botones se pintan. */
export function useCanalesEntrega() {
  return useQuery({
    queryKey: qk.entregas.canales,
    queryFn: fetchCanalesEntrega,
    // La configuración del servidor no cambia mientras se usa la app.
    staleTime: 5 * 60 * 1000,
  });
}

export function useEntregasBoleto(
  boletoId: number,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: qk.entregas.porBoleto(boletoId),
    queryFn: async () => fetchEntregasBoleto(boletoId),
    enabled: (options?.enabled ?? true) && Boolean(boletoId),
  });
}

export function useEnviarBoleto() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: EnviarBoletoInput) =>
      enviadoBoleto(await postEnviarBoletoEmail(input)),
    onSuccess: (_response, input) => {
      void queryClient.invalidateQueries({
        queryKey: qk.entregas.porBoleto(input.boletoId),
      });
      // El correo se guarda en el boleto en el mismo envío.
      void queryClient.invalidateQueries({
        queryKey: qk.boletos.detail(input.boletoId),
      });
    },
  });
}

/** Envío por WhatsApp: plantilla con el PDF del boleto como cabecera. */
export function useEnviarWhatsapp() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: EnviarWhatsappInput) =>
      enviadoBoleto(await postEnviarWhatsapp(input)),
    onSuccess: (_response, input) => {
      void queryClient.invalidateQueries({
        queryKey: qk.entregas.porBoleto(input.boletoId),
      });
      // El celular se guarda en el boleto en el mismo envío.
      void queryClient.invalidateQueries({
        queryKey: qk.boletos.detail(input.boletoId),
      });
    },
  });
}
