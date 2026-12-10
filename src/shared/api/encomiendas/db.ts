import dayjs from "dayjs";

import { getSupabase } from "@/lib/supabase/browser";
import { toAppError } from "@/lib/supabase/errors";
import { useAuthStore } from "@/stores/auth";
import { toWallClock } from "@/lib/supabase/dates";
import type { TablesInsert } from "@/types/public.types";

import type {
  Encomienda,
  EncomiendaConRelaciones,
  EncomiendaInput,
  EncomiendaPage,
} from "./types";

/**
 * Backend de `encomiendas` para la app autenticada.
 *
 * El rastreo público (`getEncomiendaByTrackingCode`) se queda en el servidor: `anon` no
 * tiene grants (§5.1).
 *
 * `id`, `codigo_rastreo`, `numero`, `serie` y `sede_id` los asigna la base
 * (identity / trigger). El cliente solo envía los datos de la encomienda.
 */

const CON_RELACIONES =
  "*,viaje:viajes(*,ruta:rutas(*),usuario:usuarios(*,sede:sedes(*))),usuario:usuarios(*,sede:sedes(*))";

export async function fetchEncomiendas({
  page,
  pageSize,
  fecha_envio,
}: EncomiendaPage): Promise<{
  rows: EncomiendaConRelaciones[];
  total: number;
}> {
  const from = (page - 1) * pageSize;

  let query = getSupabase()
    .from("encomiendas")
    .select(CON_RELACIONES, { count: "exact" })
    .order("fecha_envio", { ascending: false })
    .range(from, from + pageSize - 1);

  if (fecha_envio) {
    const desde = dayjs(fecha_envio).startOf("day").toISOString();
    const hasta = dayjs(fecha_envio).endOf("day").toISOString();
    query = query.gte("fecha_envio", desde).lt("fecha_envio", hasta);
  }

  const { data, error, count } = await query;

  if (error) throw toAppError(error);
  return {
    rows: data as unknown as EncomiendaConRelaciones[],
    total: count ?? 0,
  };
}

export async function fetchEncomiendasPorFactura(
  factura: boolean
): Promise<EncomiendaConRelaciones[]> {
  const { data, error } = await getSupabase()
    .from("encomiendas")
    .select(CON_RELACIONES)
    .eq("factura", factura)
    .order("fecha_envio", { ascending: false });

  if (error) throw toAppError(error);
  return data as unknown as EncomiendaConRelaciones[];
}

/** Encomiendas de un viaje (tabla del manifiesto). */
export async function fetchEncomiendasPorViaje(
  viajeId: number
): Promise<Encomienda[]> {
  const { data, error } = await getSupabase()
    .from("encomiendas")
    .select("*")
    .eq("viaje_id", viajeId)
    .order("numero");

  if (error) throw toAppError(error);
  return data;
}

export async function fetchEncomiendaById(
  id: number
): Promise<EncomiendaConRelaciones | null> {
  const { data, error } = await getSupabase()
    .from("encomiendas")
    .select("*,viaje:viajes(*,ruta:rutas(*),usuario:usuarios(*)),usuario:usuarios(*,sede:sedes(*))")
    .eq("id", id)
    .maybeSingle();

  if (error) throw toAppError(error);
  return data as EncomiendaConRelaciones | null;
}

export async function fetchFechasEncomiendas6Meses(): Promise<string[]> {
  const desde = dayjs().subtract(5, "month").startOf("month");

  const { data, error } = await getSupabase()
    .from("encomiendas")
    .select("fecha_envio")
    .gte("fecha_envio", desde.format("YYYY-MM-DDTHH:mm:ss"));

  if (error) throw toAppError(error);
  return data.map((row) => row.fecha_envio);
}

export async function insertEncomienda(
  input: EncomiendaInput
): Promise<{
  id: number;
  codigo_rastreo: string;
  numero: number;
  serie: string;
}> {
  const tenantId = useAuthStore.getState().user?.tenantId;
  const payload = {
    ...input,
    fecha_envio: toWallClock(input.fecha_envio),
    tenant_id: tenantId,
  } as TablesInsert<"encomiendas">;

  const { data, error } = await getSupabase()
    .from("encomiendas")
    .insert(payload)
    .select("id, codigo_rastreo, numero, serie")
    .single();

  if (error) throw toAppError(error);
  return {
    id: data.id,
    codigo_rastreo: data.codigo_rastreo,
    numero: data.numero,
    serie: data.serie,
  };
}

export async function patchEncomienda(
  id: number,
  input: EncomiendaInput
): Promise<void> {
  const { error } = await getSupabase()
    .from("encomiendas")
    .update({ ...input, fecha_envio: toWallClock(input.fecha_envio) })
    .eq("id", id);

  if (error) throw toAppError(error);
}

export async function patchEstadoEncomienda(
  id: number,
  pagado: boolean
): Promise<void> {
  const { error } = await getSupabase()
    .from("encomiendas")
    .update({ pagado })
    .eq("id", id);

  if (error) throw toAppError(error);
}

export async function anularEncomienda(id: number): Promise<void> {
  const { error } = await getSupabase()
    .from("encomiendas")
    .update({ anulado: true })
    .eq("id", id);
  if (error) throw toAppError(error);
}
