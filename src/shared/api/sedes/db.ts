import { getSupabase } from "@/lib/supabase/browser";
import { toAppError } from "@/lib/supabase/errors";

import type { AjusteContador, Sede } from "./types";

/**
 * Backend de `sedes`.
 *
 * Los contadores son la única operación que **no** puede hacer PostgREST (`+=` no
 * existe en la Data API): van por la RPC `sede_contador_ajustar`, que la base expone con
 * `security definer` y solo permite `±1` (ver `sql/06_rpcs.sql`).
 */
export async function fetchSedes(): Promise<Sede[]> {
  const { data, error } = await getSupabase()
    .from("Sede")
    .select("*")
    .order("agencia");

  if (error) throw toAppError(error);
  return data;
}

export async function fetchSedeById(id: string): Promise<Sede | null> {
  const { data, error } = await getSupabase()
    .from("Sede")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw toAppError(error);
  return data;
}

export async function ajustarContador({
  sedeId,
  campo,
  delta,
}: AjusteContador): Promise<void> {
  const { error } = await getSupabase().rpc("sede_contador_ajustar", {
    p_sede_id: sedeId,
    p_campo: campo,
    p_delta: delta,
  });

  if (error) throw toAppError(error);
}
