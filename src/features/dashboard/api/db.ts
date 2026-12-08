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
    .from("Viaje")
    .select("id,salida,Bus(asientos),Boleto(id,asiento,estado)")
    .gte("salida", start)
    .lt("salida", end)
    .order("salida", { ascending: true });

  if (error) throw toAppError(error);
  return (data ?? []) as unknown as ViajeOcupacionRaw[];
}

/** Fechas de registro de boletos en los últimos 7 días. */
export async function fetchFechasBoletos7Dias(): Promise<string[]> {
  const { data, error } = await getSupabase()
    .from("Boleto")
    .select("fechaRegistro")
    .gte("fechaRegistro", desde7Dias())
    .order("fechaRegistro", { ascending: true });

  if (error) throw toAppError(error);
  return data.map((row) => row.fechaRegistro);
}

/** Fechas de envío de encomiendas en los últimos 7 días. */
export async function fetchFechasEncomiendas7Dias(): Promise<string[]> {
  const { data, error } = await getSupabase()
    .from("Encomienda")
    .select("fechaEnvio")
    .gte("fechaEnvio", desde7Dias())
    .order("fechaEnvio", { ascending: true });

  if (error) throw toAppError(error);
  return data.map((row) => row.fechaEnvio);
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
      .from("Viaje")
      .select("salida,salidaReal,completadoAt,estado,Bus(asientos),Boleto(estado)")
      .gte("salida", start)
      .lt("salida", end),
    supabase
      .from("Boleto")
      .select("precio")
      .eq("estado", "PAGADO")
      .gte("fechaRegistro", start)
      .lt("fechaRegistro", end),
    supabase
      .from("GastoViaje")
      .select("monto")
      .gte("fechaGasto", start)
      .lt("fechaGasto", end),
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
