import dayjs from "dayjs";

import { getSupabase } from "@/lib/supabase/browser";
import { toWallClock } from "@/lib/supabase/dates";
import { toAppError } from "@/lib/supabase/errors";
import { useAuthStore } from "@/stores/auth";
import type { Database, TablesInsert } from "@/types/public.types";

import type {
  ContableResumenRow,
  ContablePage,
  ViajeCompletoRow,
  ViajeConRelaciones,
  ViajeInput,
} from "./types";

/**
 * Backend de `viajes`.
 *
 * Los joins (`ruta`, `bus`, `boletos`, `encomiendas`) los resuelve PostgREST con el embed
 * del `select`. El buscador es el único caso que la Data API no puede expresar: esta
 * versión de PostgREST (12.2.3) **rechaza** columnas de relación dentro de `or=`
 * (`PGRST100`, probado con alias y con `!inner`), así que se resuelven primero los
 * `ruta_id`/`bus_id` que coinciden y el `or` se aplica sobre columnas del propio `viajes`.
 */

const SELECT =
  "*,ruta:rutas(id,ciudad_origen,ciudad_destino),bus:buses(id,placa,asientos,foto),boletos(id,asiento,estado,codigo,metodo_pago),encomiendas(id,pagado,precio)";

const SELECT_COMPLETO =
  "*,ruta:rutas(*),bus:buses(*),boletos(*),encomiendas(*),conductores(*)";

export async function fetchViajes({
  desde,
  hasta,
  ruta_id,
  bus_id,
  search,
}: ContablePage): Promise<{ rows: ContableResumenRow[]; total: number }> {
  const { data, error } = await getSupabase().rpc("contable_resumen_periodo", {
    p_desde: desde,
    p_hasta: hasta,
    p_ruta_id: ruta_id ?? undefined,
    p_bus_id: bus_id ?? undefined,
    p_search: search ?? undefined,
  });

  if (error) throw toAppError(error);
  return {
    rows: (data as unknown as ContableResumenRow[]) ?? [],
    total: (data as unknown as ContableResumenRow[])?.length ?? 0,
  };
}

// ── Lecturas públicas y de detalle ────────────────────────────────────────────

/** Un viaje para el mapa de asientos público (proyección reducida). */
export async function fetchViaje(
  id: number
): Promise<ViajeConRelaciones | null> {
  const { data, error } = await getSupabase()
    .from("viajes")
    .select(SELECT)
    .eq("id", id)
    .maybeSingle();

  if (error) throw toAppError(error);
  return data as unknown as ViajeConRelaciones | null;
}

/** Detalle completo (manifiesto, edición). */
export async function fetchViajeCompleto(
  id: number
): Promise<ViajeCompletoRow | null> {
  const { data, error } = await getSupabase()
    .from("viajes")
    .select(SELECT_COMPLETO)
    .eq("id", id)
    .maybeSingle();

  if (error) throw toAppError(error);
  return data as unknown as ViajeCompletoRow | null;
}

/** Rango de un día en hora de pared, igual que se guarda la columna. */
const diaRange = (date: string) => ({
  start: dayjs(date).startOf("day").format("YYYY-MM-DDTHH:mm:ss"),
  end: dayjs(date).add(1, "day").startOf("day").format("YYYY-MM-DDTHH:mm:ss"),
});

export async function fetchViajesPorFecha(
  date: string
): Promise<ViajeConRelaciones[]> {
  const { start, end } = diaRange(date);

  const { data, error } = await getSupabase()
    .from("viajes")
    .select(SELECT)
    .gte("salida", start)
    .lt("salida", end);

  if (error) throw toAppError(error);
  return data as unknown as ViajeConRelaciones[];
}

export async function fetchViajesPorFechaCompleto(
  date: string
): Promise<ViajeCompletoRow[]> {
  const { start, end } = diaRange(date);

  const { data, error } = await getSupabase()
    .from("viajes")
    .select(SELECT_COMPLETO)
    .gte("salida", start)
    .lt("salida", end);

  if (error) throw toAppError(error);
  return data as unknown as ViajeCompletoRow[];
}

// ── Escrituras ────────────────────────────────────────────────────────────────

export async function findViajeDuplicado(input: {
  ruta_id: number;
  bus_id: number;
  salida: string;
}): Promise<number | null> {
  const { data, error } = await getSupabase()
    .from("viajes")
    .select("id")
    .eq("ruta_id", input.ruta_id)
    .eq("bus_id", input.bus_id)
    .eq("salida", input.salida)
    .limit(1)
    .maybeSingle();

  if (error) throw toAppError(error);
  return data?.id ?? null;
}

export async function insertViaje(input: ViajeInput): Promise<number> {
  const { conductores, ...viaje } = input;
  const tenantId = useAuthStore.getState().user?.tenantId;
  const { data, error } = await getSupabase()
    .from("viajes")
    .insert({ ...viaje, tenant_id: tenantId } as TablesInsert<"viajes">)
    .select("id")
    .single();

  if (error) throw toAppError(error);
  return data.id;
}

export async function patchViaje(
  id: number,
  input: Partial<Omit<ViajeInput, "conductores">>
): Promise<void> {
  const { error } = await getSupabase()
    .from("viajes")
    .update(input)
    .eq("id", id);
  if (error) throw toAppError(error);
}

/** Registra o corrige la hora real de salida (hora de pared, Lima). */
export async function marcarSalidaReal(
  id: number,
  salidaReal: Date | string | null
): Promise<void> {
  const { error } = await getSupabase()
    .from("viajes")
    .update({
      salida_real: salidaReal ? toWallClock(salidaReal) : null,
    })
    .eq("id", id);
  if (error) throw toAppError(error);
}

/** Registra o corrige la hora de finalización del viaje. */
export async function marcarCompletado(
  id: number,
  completadoAt: Date | string | null
): Promise<void> {
  const { error } = await getSupabase()
    .from("viajes")
    .update({
      completado_at: completadoAt ? toWallClock(completadoAt) : null,
    })
    .eq("id", id);
  if (error) throw toAppError(error);
}

/** Cancela o reactiva un viaje (estado CANCELADO / DISPONIBLE). */
export async function marcarCancelado(
  id: number,
  estado: Database["public"]["Enums"]["ViajeEstado"]
): Promise<void> {
  const { error } = await getSupabase()
    .from("viajes")
    .update({ estado })
    .eq("id", id);
  if (error) throw toAppError(error);
}

export async function removeViaje(id: number): Promise<void> {
  const { error } = await getSupabase().from("viajes").delete().eq("id", id);
  if (error) throw toAppError(error);
}

/**
 * Reproduce el `conductores: { connect }` / `set` de Prisma: primero desvincula los que
 * salen de la lista, después vincula los que entran.
 */
export async function linkConductores(
  viajeId: number,
  ids: number[]
): Promise<void> {
  const from = getSupabase().from("conductores").update({ viaje_id: null });

  const unlink =
    ids.length > 0
      ? await from.eq("viaje_id", viajeId).not("id", "in", `(${ids.join(",")})`)
      : await from.eq("viaje_id", viajeId);

  if (unlink.error) throw toAppError(unlink.error);
  if (ids.length === 0) return;

  const { error } = await getSupabase()
    .from("conductores")
    .update({ viaje_id: viajeId })
    .in("id", ids);

  if (error) throw toAppError(error);
}

/** Cuenta lo que impide borrar un viaje (mismas reglas que el router viejo). */
export async function contarDependenciasDelViaje(
  viajeId: number
): Promise<{ encomiendas: number; boletos: number }> {
  const [encomiendas, boletos] = await Promise.all([
    getSupabase()
      .from("encomiendas")
      .select("id", { count: "exact", head: true })
      .eq("viaje_id", viajeId),
    getSupabase()
      .from("boletos")
      .select("id", { count: "exact", head: true })
      .eq("viaje_id", viajeId),
  ]);

  if (encomiendas.error) throw toAppError(encomiendas.error);
  if (boletos.error) throw toAppError(boletos.error);

  return {
    encomiendas: encomiendas.count ?? 0,
    boletos: boletos.count ?? 0,
  };
}
