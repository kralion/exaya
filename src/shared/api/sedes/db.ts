import { getSupabase } from "@/lib/supabase/browser";
import { toAppError } from "@/lib/supabase/errors";

import type { Sede } from "./types";

/**
 * Backend de `sedes`.
 *
 * Los contadores de boletos/facturas ya no existen en la tabla: la secuencia de
 * comprobantes la maneja el trigger de `boletos`/`encomiendas` a través de la tabla
 * `comprobante_secuencia`.
 */
export async function fetchSedes(): Promise<Sede[]> {
  const { data, error } = await getSupabase()
    .from("sedes")
    .select("*")
    .order("agencia");

  if (error) throw toAppError(error);
  return data;
}

export async function fetchSedeById(id: number): Promise<Sede | null> {
  const { data, error } = await getSupabase()
    .from("sedes")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw toAppError(error);
  return data;
}
