import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { nanoid } from "nanoid";

import { createTRPCRouter, publicProcedure } from "@/server/api/trpc";
import { createSupabaseAdminClient } from "@/server/supabase/admin-client";
import { boletoSchema } from "@/schemas";
import { toAppError } from "@/lib/supabase/errors";

/**
 * Solo lo que el sitio público necesita del mapa de asientos y de la compra sin sesión.
 * Va con service role porque `anon` no tiene grants (§5.1 del plan); la app autenticada
 * usa `src/shared/api/boletos` directo contra PostgREST.
 */
export const boletosRouter = createTRPCRouter({
  getBoletosByStatusAndViajeId: publicProcedure
    .input(
      z.object({
        status: z.enum(["PAGADO", "RESERVADO", "DISPONIBLE"]),
        viajeId: z.string(),
      })
    )
    .query(async ({ input }) => {
      const supabase = createSupabaseAdminClient();
      const { data, error } = await supabase
        .from("Boleto")
        .select("id,asiento,estado")
        .eq("estado", input.status)
        .eq("viajeId", input.viajeId);

      if (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: toAppError(error).message,
        });
      }

      return { status: "success", response: data };
    }),

  /**
   * Compra anónima. Se mantiene aquí (y no en el cliente) porque no hay sesión: la fila
   * se inserta con el usuario de ventanilla que ya usaba el flujo público.
   */
  createBoleto: publicProcedure
    .input(boletoSchema)
    .mutation(async ({ input }) => {
      const supabase = createSupabaseAdminClient();
      const { id: _id, ...boleto } = input;

      const { error } = await supabase
        .from("Boleto")
        .insert({ ...boleto, id: nanoid() });

      if (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: toAppError(error).message,
        });
      }

      return {
        status: "success",
        message: `Asiento : ${input.asiento} registrado `,
      };
    }),
});
