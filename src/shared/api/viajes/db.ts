import dayjs from "dayjs";

import { getSupabase } from "@/lib/supabase/browser";
import { toAppError } from "@/lib/supabase/errors";
import { newId } from "@/lib/supabase/ids";

import type {
  ViajeCompletoRow,
  ViajeConRelaciones,
  ViajeInput,
  ViajePage,
} from "./types";

/**
 * Backend de `viajes`.
 *
 * Los joins (`Ruta`, `Bus`, `Boleto`, `Encomienda`) los resuelve PostgREST con el embed
 * del `select`. El buscador es el único caso que la Data API no puede expresar: esta
 * versión de PostgREST (12.2.3) **rechaza** columnas de relación dentro de `or=`
 * (`PGRST100`, probado con alias y con `!inner`), así que se resuelven primero los
 * `rutaId`/`busId` que coinciden y el `or` se aplica sobre columnas del propio `Viaje`.
 */

const SELECT =
  "*,Ruta(id,ciudadOrigen,ciudadDestino),Bus(id,placa,asientos,foto),Boleto(id,asiento,estado,codigo,metodoPago),Encomienda(id,pagado,precio)";

const SELECT_COMPLETO = "*,Ruta(*),Bus(*),Boleto(*),Encomienda(*),Conductor(*)";

/** Quita lo que rompería el árbol lógico de PostgREST. */
const sanitize = (value: string) => value.replace(/[,()*%]/g, " ").trim();

async function filtroBusqueda(search: string): Promise<string | null> {
  const term = `%${sanitize(search)}%`;

  const [rutas, buses] = await Promise.all([
    getSupabase()
      .from("Ruta")
      .select("id")
      .or(`ciudadOrigen.ilike.${term},ciudadDestino.ilike.${term}`),
    getSupabase().from("Bus").select("id").ilike("placa", term),
  ]);

  if (rutas.error) throw toAppError(rutas.error);
  if (buses.error) throw toAppError(buses.error);

  const conditions: string[] = [];
  if (rutas.data.length) {
    conditions.push(`rutaId.in.(${rutas.data.map((r) => r.id).join(",")})`);
  }
  if (buses.data.length) {
    conditions.push(`busId.in.(${buses.data.map((b) => b.id).join(",")})`);
  }

  return conditions.length ? conditions.join(",") : null;
}

export async function fetchViajes({
  page,
  pageSize,
  search,
}: ViajePage): Promise<{ rows: ViajeConRelaciones[]; total: number }> {
  const from = (page - 1) * pageSize;

  const base = getSupabase()
    .from("Viaje")
    .select(SELECT, { count: "exact" })
    .order("salida", { ascending: false })
    .range(from, from + pageSize - 1);

  const or = search?.trim() ? await filtroBusqueda(search.trim()) : null;

  // El término no coincide con ninguna ruta ni bus: la página está vacía y el total es 0.
  if (search?.trim() && !or) return { rows: [], total: 0 };

  const { data, error, count } = or ? await base.or(or) : await base;

  if (error) throw toAppError(error);
  return { rows: data as unknown as ViajeConRelaciones[], total: count ?? 0 };
}

// ── Lecturas públicas y de detalle ────────────────────────────────────────────

/** Un viaje para el mapa de asientos público (proyección reducida). */
export async function fetchViaje(
  id: string
): Promise<ViajeConRelaciones | null> {
  const { data, error } = await getSupabase()
    .from("Viaje")
    .select(SELECT)
    .eq("id", id)
    .maybeSingle();

  if (error) throw toAppError(error);
  return data as unknown as ViajeConRelaciones | null;
}

/** Detalle completo (manifiesto, edición). */
export async function fetchViajeCompleto(
  id: string
): Promise<ViajeCompletoRow | null> {
  const { data, error } = await getSupabase()
    .from("Viaje")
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
    .from("Viaje")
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
    .from("Viaje")
    .select(SELECT_COMPLETO)
    .gte("salida", start)
    .lt("salida", end);

  if (error) throw toAppError(error);
  return data as unknown as ViajeCompletoRow[];
}

// ── Escrituras ────────────────────────────────────────────────────────────────

export async function findViajeDuplicado(input: {
  rutaId: string;
  busId: string;
  salida: string;
}): Promise<string | null> {
  const { data, error } = await getSupabase()
    .from("Viaje")
    .select("id")
    .eq("rutaId", input.rutaId)
    .eq("busId", input.busId)
    .eq("salida", input.salida)
    .limit(1)
    .maybeSingle();

  if (error) throw toAppError(error);
  return data?.id ?? null;
}

export async function insertViaje(input: ViajeInput): Promise<string> {
  const { conductores: _conductores, ...viaje } = input;

  const { data, error } = await getSupabase()
    .from("Viaje")
    .insert({ ...viaje, id: newId() })
    .select("id")
    .single();

  if (error) throw toAppError(error);
  return data.id;
}

export async function patchViaje(
  id: string,
  input: Omit<ViajeInput, "conductores">
): Promise<void> {
  const { error } = await getSupabase()
    .from("Viaje")
    .update(input)
    .eq("id", id);
  if (error) throw toAppError(error);
}

export async function removeViaje(id: string): Promise<void> {
  const { error } = await getSupabase().from("Viaje").delete().eq("id", id);
  if (error) throw toAppError(error);
}

/**
 * Reproduce el `conductores: { connect }` / `set` de Prisma: primero desvincula los que
 * salen de la lista, después vincula los que entran.
 */
export async function linkConductores(
  viajeId: string,
  ids: string[]
): Promise<void> {
  const from = getSupabase().from("Conductor").update({ viajeId: null });

  const unlink =
    ids.length > 0
      ? await from.eq("viajeId", viajeId).not("id", "in", `(${ids.join(",")})`)
      : await from.eq("viajeId", viajeId);

  if (unlink.error) throw toAppError(unlink.error);
  if (ids.length === 0) return;

  const { error } = await getSupabase()
    .from("Conductor")
    .update({ viajeId })
    .in("id", ids);

  if (error) throw toAppError(error);
}

/** Cuenta lo que impide borrar un viaje (mismas reglas que el router viejo). */
export async function contarDependenciasDelViaje(
  viajeId: string
): Promise<{ encomiendas: number; boletos: number }> {
  const [encomiendas, boletos] = await Promise.all([
    getSupabase()
      .from("Encomienda")
      .select("id", { count: "exact", head: true })
      .eq("viajeId", viajeId),
    getSupabase()
      .from("Boleto")
      .select("id", { count: "exact", head: true })
      .eq("viajeId", viajeId),
  ]);

  if (encomiendas.error) throw toAppError(encomiendas.error);
  if (boletos.error) throw toAppError(boletos.error);

  return {
    encomiendas: encomiendas.count ?? 0,
    boletos: boletos.count ?? 0,
  };
}
