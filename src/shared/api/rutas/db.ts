import { getSupabase } from "@/lib/supabase/browser";
import { toAppError } from "@/lib/supabase/errors";

import type { Ruta } from "./types";

/**
 * The only layer that talks to the backend for `rutas`.
 *
 * Reads go through PostgREST with the user's JWT: `Ruta` tiene SELECT para
 * `authenticated` y la policy decide el resto. No `service_role` aquí.
 */
const COLUMNS =
  "id,tenantId,ciudadOrigen,ciudadDestino,terminalOrigen,terminalDestino,duracionEstimada";

export async function fetchRutas(): Promise<Ruta[]> {
  const { data, error } = await getSupabase()
    .from("Ruta")
    .select(COLUMNS)
    .order("ciudadOrigen");

  if (error) throw toAppError(error);
  return data;
}
