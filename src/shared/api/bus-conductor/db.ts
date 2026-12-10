import { getSupabase } from "@/lib/supabase/browser";
import { toAppError } from "@/lib/supabase/errors";
import { useAuthStore } from "@/stores/auth";
import type { TablesInsert } from "@/types/public.types";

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
 * Todo va con el JWT del usuario y RLS decide: `buses` y `conductores` tienen select y
 * escritura para `authenticated`. `deleteConductor` además exige rol ADMIN en el router
 * viejo; hoy eso lo cubre la configuración de la base (ver §5.1 del plan).
 */

const BUS_LIST_COLUMNS = "id,placa,modelo,asientos,foto";

const CONDUCTOR_LIST_COLUMNS =
  "id,nombres,apellidos,numero_licencia,clase_licencia,disponibilidad";

// ── Buses ────────────────────────────────────────────────────────────────────

export async function fetchBuses(): Promise<BusRow[]> {
  const { data, error } = await getSupabase()
    .from("buses")
    .select(BUS_LIST_COLUMNS)
    .order("placa");

  if (error) throw toAppError(error);
  return data;
}

export async function fetchBusById(id: number): Promise<Bus | null> {
  const { data, error } = await getSupabase()
    .from("buses")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw toAppError(error);
  return data;
}

export async function insertBus(input: BusInput): Promise<void> {
  const tenantId = useAuthStore.getState().user?.tenantId;
  const { error } = await getSupabase()
    .from("buses")
    .insert({ ...input, tenant_id: tenantId } as TablesInsert<"buses">);

  if (error) throw toAppError(error);
}

export async function patchBus(id: number, input: BusInput): Promise<void> {
  const { error } = await getSupabase().from("buses").update(input).eq("id", id);

  if (error) throw toAppError(error);
}

export async function removeBus(id: number): Promise<void> {
  const { error } = await getSupabase().from("buses").delete().eq("id", id);

  if (error) throw toAppError(error);
}

// ── Conductores ──────────────────────────────────────────────────────────────

export async function fetchConductores(): Promise<ConductorRow[]> {
  const { data, error } = await getSupabase()
    .from("conductores")
    .select(CONDUCTOR_LIST_COLUMNS)
    .order("apellidos");

  if (error) throw toAppError(error);
  return data;
}

export async function fetchConductorById(
  id: number
): Promise<Conductor | null> {
  const { data, error } = await getSupabase()
    .from("conductores")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw toAppError(error);
  return data;
}

export async function insertConductor(input: ConductorInput): Promise<void> {
  const { error } = await getSupabase()
    .from("conductores")
    .insert(input as TablesInsert<"conductores">);

  if (error) throw toAppError(error);
}

export async function patchConductor(
  id: number,
  input: ConductorInput
): Promise<void> {
  const { error } = await getSupabase()
    .from("conductores")
    .update(input)
    .eq("id", id);

  if (error) throw toAppError(error);
}

export async function fetchConductoresPorViaje(
  viajeId: number
): Promise<Conductor[]> {
  const { data, error } = await getSupabase()
    .from("conductores")
    .select("*")
    .eq("viaje_id", viajeId)
    .order("apellidos");

  if (error) throw toAppError(error);
  return data;
}

export async function removeConductor(id: number): Promise<void> {
  const { error } = await getSupabase().from("conductores").delete().eq("id", id);

  if (error) throw toAppError(error);
}
