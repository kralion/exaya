import { getSupabase } from "@/lib/supabase/browser";
import { toAppError } from "@/lib/supabase/errors";

import type { Ruta } from "./types";

/**
 * The only layer that talks to the backend for `rutas`.
 *
 * Reads go through PostgREST with the user's JWT: `rutas` tiene SELECT para
 * `authenticated` y la policy decide el resto. No `service_role` aquí.
 */
const COLUMNS =
  "id,tenant_id,ciudad_origen,ciudad_destino,terminal_origen,terminal_destino,duracion_estimada,created_at";

export async function fetchRutas(): Promise<Ruta[]> {
  const { data, error } = await getSupabase()
    .from("rutas")
    .select(COLUMNS)
    .order("ciudad_origen");

  if (error) throw toAppError(error);
  return data;
}
