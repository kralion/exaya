import { getSupabase } from "@/lib/supabase/browser";
import { toAppError } from "@/lib/supabase/errors";
import { toWallClock } from "@/lib/supabase/dates";

import type { GastoInsert, GastoUpdate, GastoViaje } from "./types";

/** Lectura de los gastos de un viaje, ordenados por fecha de gasto. */
export async function fetchGastosPorViaje(
  viajeId: number
): Promise<GastoViaje[]> {
  const { data, error } = await getSupabase()
    .from("gastos_viaje")
    .select("*")
    .eq("viaje_id", viajeId)
    .order("fecha_gasto", { ascending: false });

  if (error) throw toAppError(error);
  return (data ?? []) as unknown as GastoViaje[];
}

/** Crea un gasto. `fecha_gasto` defaults a ahora (hora de pared, Lima). */
export async function insertGasto(input: GastoInsert): Promise<number> {
  const payload = {
    ...input,
    fecha_gasto: input.fecha_gasto ?? toWallClock(new Date()),
  };
  const { data, error } = await getSupabase()
    .from("gastos_viaje")
    .insert(payload)
    .select("id")
    .single();

  if (error) throw toAppError(error);
  return data.id;
}

/** Edita un gasto. Si no se envía `fecha_gasto`, se conserva el valor original. */
export async function updateGasto(
  id: number,
  input: GastoUpdate
): Promise<void> {
  const { error } = await getSupabase()
    .from("gastos_viaje")
    .update(input)
    .eq("id", id);
  if (error) throw toAppError(error);
}

/** Elimina un gasto. */
export async function deleteGasto(id: number): Promise<void> {
  const { error } = await getSupabase()
    .from("gastos_viaje")
    .delete()
    .eq("id", id);
  if (error) throw toAppError(error);
}
