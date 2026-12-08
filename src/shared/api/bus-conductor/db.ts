import { getSupabase } from "@/lib/supabase/browser";
import { toAppError } from "@/lib/supabase/errors";
import { newId } from "@/lib/supabase/ids";

import type {
  Bus,
  BusInput,
  BusRow,
  Conductor,
  ConductorInput,
  ConductorRow,
} from "./types";

/**
 * Única capa que habla con el backend para `bus-conductor`.
 *
 * Todo va con el JWT del usuario y RLS decide: `Bus` y `Conductor` tienen select y
 * escritura para `authenticated`. `deleteConductor` además exige rol ADMIN en el router
 * viejo; hoy eso lo cubre la configuración de la base (ver §5.1 del plan).
 */

const BUS_LIST_COLUMNS = "id,placa,modelo,asientos,foto";

const CONDUCTOR_LIST_COLUMNS =
  "id,nombres,apellidos,numeroLicencia,claseLicencia,disponibilidad";

// ── Buses ────────────────────────────────────────────────────────────────────

export async function fetchBuses(): Promise<BusRow[]> {
  const { data, error } = await getSupabase()
    .from("Bus")
    .select(BUS_LIST_COLUMNS)
    .order("placa");

  if (error) throw toAppError(error);
  return data;
}

export async function fetchBusById(id: string): Promise<Bus | null> {
  const { data, error } = await getSupabase()
    .from("Bus")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw toAppError(error);
  return data;
}

export async function insertBus(input: BusInput): Promise<void> {
  const { error } = await getSupabase()
    .from("Bus")
    .insert({ ...input, id: newId() });

  if (error) throw toAppError(error);
}

export async function patchBus(id: string, input: BusInput): Promise<void> {
  const { error } = await getSupabase().from("Bus").update(input).eq("id", id);

  if (error) throw toAppError(error);
}

export async function removeBus(id: string): Promise<void> {
  const { error } = await getSupabase().from("Bus").delete().eq("id", id);

  if (error) throw toAppError(error);
}

// ── Conductores ──────────────────────────────────────────────────────────────

export async function fetchConductores(): Promise<ConductorRow[]> {
  const { data, error } = await getSupabase()
    .from("Conductor")
    .select(CONDUCTOR_LIST_COLUMNS)
    .order("apellidos");

  if (error) throw toAppError(error);
  return data;
}

export async function fetchConductorById(
  id: string
): Promise<Conductor | null> {
  const { data, error } = await getSupabase()
    .from("Conductor")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw toAppError(error);
  return data;
}

export async function insertConductor(input: ConductorInput): Promise<void> {
  const { error } = await getSupabase()
    .from("Conductor")
    .insert({ ...input, id: newId() });

  if (error) throw toAppError(error);
}

export async function patchConductor(
  id: string,
  input: ConductorInput
): Promise<void> {
  const { error } = await getSupabase()
    .from("Conductor")
    .update(input)
    .eq("id", id);

  if (error) throw toAppError(error);
}

export async function fetchConductoresPorViaje(
  viajeId: string
): Promise<Conductor[]> {
  const { data, error } = await getSupabase()
    .from("Conductor")
    .select("*")
    .eq("viajeId", viajeId)
    .order("apellidos");

  if (error) throw toAppError(error);
  return data;
}

export async function removeConductor(id: string): Promise<void> {
  const { error } = await getSupabase().from("Conductor").delete().eq("id", id);

  if (error) throw toAppError(error);
}
