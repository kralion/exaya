import { createTRPCRouter, publicProcedure } from "@/server/api/trpc";
import { createSupabaseAdminClient } from "@/server/supabase/admin-client";

/**
 * Único procedure de `sedes`: `/registro` lista las sedes **sin sesión**, y `anon` no
 * tiene grants en `public` (§5.1 del plan). El resto del feature usa PostgREST directo
 * (`src/shared/api/sedes`).
 */
export const sedesRouter = createTRPCRouter({
  getAllSedes: publicProcedure.query(async () => {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase.from("Sede").select("*");

    if (error) {
      throw new Error(error.message);
    }

    return data;
  }),
});
