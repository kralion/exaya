import dayjs from "dayjs";

import { getSupabase } from "@/lib/supabase/browser";
import { toAppError } from "@/lib/supabase/errors";

import type { KpiViajeRaw, KpisSemanalesRaw, ViajeOcupacionRaw } from "./types";

/** Rango de hoy en hora de pared, igual que se guarda la columna `salida`. */
const hoyRange = () => ({
  start: dayjs().startOf("day").format("YYYY-MM-DDTHH:mm:ss"),
  end: dayjs().add(1, "day").startOf("day").format("YYYY-MM-DDTHH:mm:ss"),
});

/** Inicio del día más antiguo de la ventana de 7 días (hoy incluido). */
const desde7Dias = () => dayjs().subtract(6, "day").startOf("day").format("YYYY-MM-DDTHH:mm:ss");

/** Viajes programados para hoy, con asientos del bus y boletos por asiento. */
export async function fetchOcupacionHoy(): Promise<ViajeOcupacionRaw[]> {
  const { start, end } = hoyRange();

  const { data, error } = await getSupabase()
    .from("viajes")
    .select("id,salida,buses(asientos),boletos(id,asiento,estado)")
    .gte("salida", start)
    .lt("salida", end)
    .order("salida", { ascending: true });

  if (error) throw toAppError(error);
  return (data ?? []) as unknown as ViajeOcupacionRaw[];
}

/** Fechas de registro de boletos en los últimos 7 días. */
export async function fetchFechasBoletos7Dias(): Promise<string[]> {
  const { data, error } = await getSupabase()
    .from("boletos")
    .select("fecha_registro")
    .gte("fecha_registro", desde7Dias())
    .order("fecha_registro", { ascending: true });

  if (error) throw toAppError(error);
  return data.map((row) => row.fecha_registro);
}

/** Fechas de envío de encomiendas en los últimos 7 días. */
export async function fetchFechasEncomiendas7Dias(): Promise<string[]> {
  const { data, error } = await getSupabase()
    .from("encomiendas")
    .select("fecha_envio")
    .gte("fecha_envio", desde7Dias())
    .order("fecha_envio", { ascending: true });

  if (error) throw toAppError(error);
  return data.map((row) => row.fecha_envio);
}

/** Inicio del lunes de esta semana, hasta la hora actual, en hora de pared. */
const semanaActualRange = () => {
  const ahora = dayjs();
  const diasDesdeLunes = (ahora.day() + 6) % 7;
  const start = ahora
    .startOf("day")
    .subtract(diasDesdeLunes, "day")
    .format("YYYY-MM-DDTHH:mm:ss");

  return { start, end: ahora.format("YYYY-MM-DDTHH:mm:ss.SSS") };
};

/** Datos reales para los KPIs de la semana actual, desde el lunes hasta ahora. */
export async function fetchKpisSemanales(): Promise<KpisSemanalesRaw> {
  const { start, end } = semanaActualRange();
  const supabase = getSupabase();

  const [viajesResult, boletosResult, gastosResult] = await Promise.all([
    supabase
      .from("viajes")
      .select("salida,salida_real,completado_at,estado,buses(asientos),boletos(estado)")
      .gte("salida", start)
      .lt("salida", end),
    supabase
      .from("boletos")
      .select("precio")
      .eq("estado", "PAGADO")
      .gte("fecha_registro", start)
      .lt("fecha_registro", end),
    supabase
      .from("gastos_viaje")
      .select("monto")
      .gte("fecha_gasto", start)
      .lt("fecha_gasto", end),
  ]);

  if (viajesResult.error) throw toAppError(viajesResult.error);
  if (boletosResult.error) throw toAppError(boletosResult.error);
  if (gastosResult.error) throw toAppError(gastosResult.error);

  return {
    viajes: (viajesResult.data ?? []) as unknown as KpiViajeRaw[],
    boletosPagados: boletosResult.data ?? [],
    gastos: gastosResult.data ?? [],
  };
}
