import type { Database } from "@/types/public.types";

type BoletoEstado = Database["public"]["Enums"]["BoletoEstado"];

/** Fila cruda de `viajes` con su bus y sus boletos, para cálculo de ocupación. */
export type ViajeOcupacionRaw = {
  id: number;
  salida: string;
  buses: { asientos: number } | null;
  boletos: { id: number; asiento: number; estado: BoletoEstado }[] | null;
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
  salida_real: string | null;
  completado_at: string | null;
  estado: Database["public"]["Enums"]["ViajeEstado"];
  buses: { asientos: number } | null;
  boletos: { estado: BoletoEstado }[] | null;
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
