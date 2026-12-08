import type { Database } from "@/types/public.types";

type BoletoEstado = Database["public"]["Enums"]["BoletoEstado"];

/** Fila cruda de `Viaje` con su bus y sus boletos, para cálculo de ocupación. */
export type ViajeOcupacionRaw = {
  id: string;
  salida: string;
  Bus: { asientos: number } | null;
  Boleto: { id: string; asiento: number; estado: BoletoEstado }[] | null;
};

/** Fila del gráfico de ocupación de viajes de hoy. */
export type OcupacionRow = {
  viaje: string; // "HH:mm"
  ocupacion: number; // %
  total: number;
  ocupados: number; // PAGADO
  reservados: number; // RESERVADO
  disponibles: number; // DISPONIBLE
};

export type KpiViajeRaw = {
  salida: string;
  salidaReal: string | null;
  completadoAt: string | null;
  estado: Database["public"]["Enums"]["ViajeEstado"];
  Bus: { asientos: number } | null;
  Boleto: { estado: BoletoEstado }[] | null;
};

export type KpisSemanalesRaw = {
  viajes: KpiViajeRaw[];
  boletosPagados: { precio: number }[];
  gastos: { monto: number }[];
};

export type KpisSemanales = {
  eficienciaOperativa: number | null;
  utilidadEmpresarial: number | null;
  puntualidadViajes: number | null;
  viajesCompletados: number | null;
};

/** Fila de conteo diario (boletos o encomiendas de los últimos 7 días). */
export type ConteoDiaRow = {
  name: string; // "LUN", "MAR", …
  value: number;
};
