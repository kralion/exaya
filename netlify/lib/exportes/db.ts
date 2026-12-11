/**
 * Lecturas de backend para los reportes de exportes.
 *
 * Todas las queries filtran `tenant_id` explícitamente porque la funcion corre con
 * service role (RLS no se aplica).
 *
 * PostgREST trunca en silencio a `max-rows` (1000): toda lectura que puede superar
 * ese volumen pagina con `range()` hasta agotar los resultados.
 *
 * El cierre del contador agrupa por fecha de venta/registro (decisión #1):
 * boletos por `fecha_registro`, encomiendas por `fecha_envio` y gastos por
 * `fecha_gasto`, todo en hora de pared `[desde 00:00, hasta+1 00:00)`.
 */

import { serviceClient } from "../supabase";
import type { Database } from "@/types/public.types";

type Tables = Database["public"]["Tables"];

/** Boleto con la agencia que lo vendió embebida. */
export type BoletoConSede = Tables["boletos"]["Row"] & {
  sedes: { agencia: string } | null;
};

/** Un viaje completo con conductores, boletos, encomiendas y gastos. */
export type ViajeCompleto = Tables["viajes"]["Row"] & {
  ruta: Tables["rutas"]["Row"];
  bus: Tables["buses"]["Row"];
  conductores: Tables["conductores"]["Row"][];
  boletos: BoletoConSede[];
  encomiendas: Tables["encomiendas"]["Row"][];
  gastos: Tables["gastos_viaje"]["Row"][];
};

/** Un viaje de un periodo, ya filtrado por tenant. */
export type ViajePeriodo = {
  id: number;
  salida: string;
  salida_real: string | null;
  estado: string;
  ruta: { ciudad_origen: string; ciudad_destino: string };
  bus: { placa: string; modelo: string | null; asientos: number };
  tenant_id: number;
};

export type Empresa = { nombre: string; slug: string };

const SELECT_VIAJE =
  "*,ruta:rutas(*),bus:buses(*),conductores(*),boletos(*,sedes(agencia)),encomiendas(*),gastos:gastos_viaje(*)";

const PAGE_SIZE = 1000;
const CHUNK = 100;

/** `hasta` (`YYYY-MM-DD`) → inicio del día siguiente, en hora de pared. */
export function diaSiguiente(hasta: string): string {
  const [y, m, d] = hasta.split("-").map(Number);
  const utc = new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1));
  utc.setUTCDate(utc.getUTCDate() + 1);
  return utc.toISOString().slice(0, 10) + "T00:00:00";
}

/** Empresa del tenant (nombre y slug para encabezados y nombres de archivo). */
export async function fetchEmpresa(tenantId: number): Promise<Empresa | null> {
  const { data, error } = await serviceClient()
    .from("empresas")
    .select("nombre,slug")
    .eq("id", tenantId)
    .maybeSingle();

  if (error) throw error;
  return data ?? null;
}

/** Detalle completo de un viaje (manifiesto). Filtra tenant_id. */
export async function fetchViajeCompleto({
  viajeId,
  tenantId,
}: {
  viajeId: number;
  tenantId: number;
}): Promise<ViajeCompleto | null> {
  const { data, error } = await serviceClient()
    .from("viajes")
    .select(SELECT_VIAJE)
    .eq("id", viajeId)
    .eq("tenant_id", tenantId)
    .maybeSingle();

  if (error) throw error;
  return data as unknown as ViajeCompleto | null;
}

/** Viajes por ids (los que tienen ventas o gastos en el periodo), por salida. */
export async function fetchViajesByIds({
  tenantId,
  ids,
}: {
  tenantId: number;
  ids: number[];
}): Promise<ViajePeriodo[]> {
  const db = serviceClient();
  const rows: ViajePeriodo[] = [];

  for (let i = 0; i < ids.length; i += CHUNK) {
    const chunk = ids.slice(i, i + CHUNK);
    const { data, error } = await db
      .from("viajes")
      .select(
        "id,salida,salida_real,estado,tenant_id,ruta:rutas(ciudad_origen,ciudad_destino),bus:buses(placa,modelo,asientos)"
      )
      .eq("tenant_id", tenantId)
      .in("id", chunk)
      .order("salida", { ascending: true });

    if (error) throw error;
    rows.push(...((data ?? []) as unknown as ViajePeriodo[]));
  }

  rows.sort((a, b) => a.salida.localeCompare(b.salida));
  return rows;
}

/**
 * Boletos PAGADO vendidos en el rango, paginados.
 * La fecha es `fecha_registro` (venta), no la salida del viaje.
 */
export async function fetchBoletosRango({
  tenantId,
  desde,
  hasta,
}: {
  tenantId: number;
  desde: string;
  hasta: string;
}): Promise<BoletoConSede[]> {
  const db = serviceClient();
  const rows: BoletoConSede[] = [];
  const desdeIso = `${desde}T00:00:00`;
  const hastaIso = diaSiguiente(hasta);

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await db
      .from("boletos")
      .select("*,sedes(agencia)")
      .eq("tenant_id", tenantId)
      .eq("estado", "PAGADO")
      .gte("fecha_registro", desdeIso)
      .lt("fecha_registro", hastaIso)
      .order("fecha_registro", { ascending: true })
      .order("id", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw error;
    const page = (data ?? []) as unknown as BoletoConSede[];
    rows.push(...page);
    if (page.length < PAGE_SIZE) break;
  }

  return rows;
}

/** Encomiendas enviadas en el rango, paginadas. La fecha es `fecha_envio`. */
export async function fetchEncomiendasRango({
  tenantId,
  desde,
  hasta,
}: {
  tenantId: number;
  desde: string;
  hasta: string;
}): Promise<Tables["encomiendas"]["Row"][]> {
  const db = serviceClient();
  const rows: Tables["encomiendas"]["Row"][] = [];
  const desdeIso = `${desde}T00:00:00`;
  const hastaIso = diaSiguiente(hasta);

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await db
      .from("encomiendas")
      .select("*")
      .eq("tenant_id", tenantId)
      .not("viaje_id", "is", null)
      .gte("fecha_envio", desdeIso)
      .lt("fecha_envio", hastaIso)
      .order("fecha_envio", { ascending: true })
      .order("id", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw error;
    const page = data ?? [];
    rows.push(...page);
    if (page.length < PAGE_SIZE) break;
  }

  return rows;
}

/** Gastos del periodo por `fecha_gasto`, paginados. */
export async function fetchGastosRango({
  tenantId,
  desde,
  hasta,
}: {
  tenantId: number;
  desde: string;
  hasta: string;
}): Promise<Tables["gastos_viaje"]["Row"][]> {
  const db = serviceClient();
  const rows: Tables["gastos_viaje"]["Row"][] = [];
  const desdeIso = `${desde}T00:00:00`;
  const hastaIso = diaSiguiente(hasta);

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await db
      .from("gastos_viaje")
      .select("*")
      .eq("tenant_id", tenantId)
      .gte("fecha_gasto", desdeIso)
      .lt("fecha_gasto", hastaIso)
      .order("fecha_gasto", { ascending: true })
      .order("id", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw error;
    const page = data ?? [];
    rows.push(...page);
    if (page.length < PAGE_SIZE) break;
  }

  return rows;
}

/** Resumen por viaje del periodo via RPC. Agrega conteos e importes de boletos y encomiendas en SQL. */
export type ContableResumenRow = {
  id: number;
  ruta_ciudad_origen: string;
  ruta_ciudad_destino: string;
  salida: string;
  bus_placa: string;
  boletos_count: number;
  encomiendas_count: number;
  boletos_total: number;
  encomiendas_total: number;
  total_income: number;
};

export async function fetchResumenPeriodo({
  tenantId,
  desde,
  hasta,
  ruta_id,
  bus_id,
  search,
}: {
  tenantId: number;
  desde: string;
  hasta: string;
  ruta_id?: number | null;
  bus_id?: number | null;
  search?: string | null;
}): Promise<ContableResumenRow[]> {
  const db = serviceClient();
  const { data, error } = await db.rpc("contable_resumen_periodo", {
    p_tenant_id: tenantId,
    p_desde: desde,
    p_hasta: hasta,
    p_ruta_id: ruta_id ?? null,
    p_bus_id: bus_id ?? null,
    p_search: search ?? null,
  });

  if (error) throw error;
  return (data as unknown as ContableResumenRow[]) ?? [];
}

/** Conductores de varios viajes, en chunks de viaje_id y paginado por chunk. */
export async function fetchConductoresViajes({
  tenantId,
  viajeIds,
}: {
  tenantId: number;
  viajeIds: number[];
}): Promise<Tables["conductores"]["Row"][]> {
  const db = serviceClient();
  const rows: Tables["conductores"]["Row"][] = [];

  for (let i = 0; i < viajeIds.length; i += CHUNK) {
    const chunk = viajeIds.slice(i, i + CHUNK);
    for (let from = 0; ; from += PAGE_SIZE) {
      const { data, error } = await db
        .from("conductores")
        .select("*")
        .eq("tenant_id", tenantId)
        .in("viaje_id", chunk)
        .order("id", { ascending: true })
        .range(from, from + PAGE_SIZE - 1);

      if (error) throw error;
      const page = data ?? [];
      rows.push(...page);
      if (page.length < PAGE_SIZE) break;
    }
  }

  return rows;
}
