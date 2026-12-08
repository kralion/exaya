import dayjs from "dayjs";

import { getSupabase } from "@/lib/supabase/browser";
import { toAppError } from "@/lib/supabase/errors";
import { newId } from "@/lib/supabase/ids";
import { toWallClock } from "@/lib/supabase/dates";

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
 * tiene grants (§5.1). El folio lo sigue dando el `SERIAL` de `numero`.
 */

const CON_RELACIONES =
  "*,Viaje(*,Ruta(*),Usuario(*,Sede(*))),Usuario(*,Sede(*))";

const sanitize = (value: string) => value.replace(/[,()*%]/g, " ").trim();

export async function fetchEncomiendas({
  page,
  pageSize,
  search,
}: EncomiendaPage): Promise<{
  rows: EncomiendaConRelaciones[];
  total: number;
}> {
  const from = (page - 1) * pageSize;

  let query = getSupabase()
    .from("Encomienda")
    .select(CON_RELACIONES, { count: "exact" })
    .order("fechaEnvio", { ascending: false })
    .range(from, from + pageSize - 1);

  if (search?.trim()) {
    const term = `%${sanitize(search)}%`;
    query = query.or(
      `remitenteDni.ilike.${term},destinatarioDni.ilike.${term},codigoRastreo.ilike.${term}`
    );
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
    .from("Encomienda")
    .select(CON_RELACIONES)
    .eq("factura", factura)
    .order("fechaEnvio", { ascending: false });

  if (error) throw toAppError(error);
  return data as unknown as EncomiendaConRelaciones[];
}

/** Encomiendas de un viaje (tabla del manifiesto). */
export async function fetchEncomiendasPorViaje(
  viajeId: string
): Promise<Encomienda[]> {
  const { data, error } = await getSupabase()
    .from("Encomienda")
    .select("*")
    .eq("viajeId", viajeId)
    .order("numero");

  if (error) throw toAppError(error);
  return data;
}

export async function fetchEncomiendaById(
  id: string
): Promise<EncomiendaConRelaciones | null> {
  const { data, error } = await getSupabase()
    .from("Encomienda")
    .select("*,Viaje(*,Ruta(*),Usuario(*)),Usuario(*,Sede(*))")
    .eq("id", id)
    .maybeSingle();

  if (error) throw toAppError(error);
  return data as EncomiendaConRelaciones | null;
}

export async function fetchFechasEncomiendas6Meses(): Promise<string[]> {
  const desde = dayjs().subtract(5, "month").startOf("month");

  const { data, error } = await getSupabase()
    .from("Encomienda")
    .select("fechaEnvio")
    .gte("fechaEnvio", desde.format("YYYY-MM-DDTHH:mm:ss"));

  if (error) throw toAppError(error);
  return data.map((row) => row.fechaEnvio);
}

export async function insertEncomienda(input: EncomiendaInput): Promise<void> {
  const { error } = await getSupabase()
    .from("Encomienda")
    .insert({
      ...input,
      id: newId(),
      fechaEnvio: toWallClock(input.fechaEnvio),
    });

  if (error) throw toAppError(error);
}

export async function patchEncomienda(
  id: string,
  input: EncomiendaInput
): Promise<void> {
  const { error } = await getSupabase()
    .from("Encomienda")
    .update({ ...input, fechaEnvio: toWallClock(input.fechaEnvio) })
    .eq("id", id);

  if (error) throw toAppError(error);
}

export async function patchEstadoEncomienda(
  id: string,
  pagado: boolean
): Promise<void> {
  const { error } = await getSupabase()
    .from("Encomienda")
    .update({ pagado })
    .eq("id", id);

  if (error) throw toAppError(error);
}

export async function removeEncomienda(id: string): Promise<void> {
  const { error } = await getSupabase()
    .from("Encomienda")
    .delete()
    .eq("id", id);
  if (error) throw toAppError(error);
}
