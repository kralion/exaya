import { getSupabase } from "@/lib/supabase/browser";
import { toAppError } from "@/lib/supabase/errors";
import { useAuthStore } from "@/stores/auth";
import type { TablesInsert } from "@/types/public.types";

import type { Ruta, RutaInput } from "./types";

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

export async function fetchRutaById(id: number): Promise<Ruta | null> {
  const { data, error } = await getSupabase()
    .from("rutas")
    .select(COLUMNS)
    .eq("id", id)
    .maybeSingle();

  if (error) throw toAppError(error);
  return data;
}

export async function insertRuta(input: RutaInput): Promise<void> {
  const tenantId = useAuthStore.getState().user?.tenantId;
  const { error } = await getSupabase()
    .from("rutas")
    .insert({ ...input, tenant_id: tenantId } as TablesInsert<"rutas">);

  if (error) throw toAppError(error);
}

export async function patchRuta(id: number, input: RutaInput): Promise<void> {
  const { error } = await getSupabase()
    .from("rutas")
    .update(input)
    .eq("id", id);

  if (error) throw toAppError(error);
}

export async function removeRuta(id: number): Promise<void> {
  const { error } = await getSupabase()
    .from("rutas")
    .delete()
    .eq("id", id);

  if (error) throw toAppError(error);
}
