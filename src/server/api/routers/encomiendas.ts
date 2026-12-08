import { z } from "zod";
import { TRPCError } from "@trpc/server";

import { createTRPCRouter, publicProcedure } from "@/server/api/trpc";
import { createSupabaseAdminClient } from "@/server/supabase/admin-client";
import { toAppError } from "@/lib/supabase/errors";
import type { Database } from "@/types/public.types";

type Tablas = Database["public"]["Tables"];

/** Lo que pinta el rastreo: la encomienda completa + viaje + ruta. */
export type EncomiendaRastreo = Tablas["Encomienda"]["Row"] & {
  viaje: (Tablas["Viaje"]["Row"] & { ruta: Tablas["Ruta"]["Row"] }) | null;
};

/**
 * Rastreo público. Sin sesión, así que va con service role y devuelve solo lo que pinta
 * la pantalla de rastreo (encomienda + viaje + ruta).
 */
export const encomiendasRouter = createTRPCRouter({
  getEncomiendaByTrackingCode: publicProcedure
    .input(z.object({ codigoRastreo: z.string() }))
    .query(async ({ input }) => {
      const supabase = createSupabaseAdminClient();
      const { data, error } = await supabase
        .from("Encomienda")
        .select("*,Viaje(*,Ruta(*))")
        .eq("codigoRastreo", input.codigoRastreo)
        .limit(1)
        .maybeSingle();

      if (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: toAppError(error).message,
        });
      }

      if (!data) {
        return { status: "success" as const, response: null };
      }

      const row = data as unknown as Tablas["Encomienda"]["Row"] & {
        Viaje?: (Tablas["Viaje"]["Row"] & { Ruta?: Tablas["Ruta"]["Row"] }) | null;
      };
      const { Viaje, ...encomienda } = row;

      const response: EncomiendaRastreo = {
        ...encomienda,
        viaje: Viaje ? { ...Viaje, ruta: Viaje.Ruta! } : null,
      };

      return { status: "success" as const, response };
    }),
});
