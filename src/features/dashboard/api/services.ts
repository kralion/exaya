import dayjs from "dayjs";

import type {
  ConteoDiaRow,
  KpisSemanales,
  KpisSemanalesRaw,
  OcupacionRow,
  ViajeOcupacionRaw,
} from "./types";

/** Comisión que retiene la empresa sobre los ingresos (15 %). */
export const COMISION_EMPRESA = 0.85;

const contaBoletos = (
  boletos: ViajeOcupacionRaw["boletos"]
): { pagados: number; reservados: number; disponibles: number } => {
  let pagados = 0;
  let reservados = 0;
  let disponibles = 0;

  for (const boleto of boletos ?? []) {
    switch (boleto.estado) {
      case "PAGADO":
        pagados += 1;
        break;
      case "RESERVADO":
        reservados += 1;
        break;
      case "DISPONIBLE":
        disponibles += 1;
        break;
    }
  }

  return { pagados, reservados, disponibles };
};

/** Un viaje por fila: ocupación = pagados / asientos del bus. */
export const shapeOcupacionHoy = (rows: ViajeOcupacionRaw[]): OcupacionRow[] =>
  rows.map((row) => {
    const total = row.buses?.asientos ?? 0;
    const { pagados, reservados, disponibles } = contaBoletos(row.boletos);
    const ocupacion = total ? Math.round((pagados / total) * 100) : 0;
    const viaje = dayjs(row.salida).format("HH:mm");

    return { viaje, ocupacion, total, ocupados: pagados, reservados, disponibles };
  });

/** Agrupa fechas en los últimos 7 días, del más viejo al más nuevo. */
export const shapeConteo7Dias = (fechas: string[]): ConteoDiaRow[] => {
  const buckets = Array.from({ length: 7 }, (_, i) => {
    const day = dayjs().subtract(6 - i, "day");
    return {
      key: day.startOf("day").format("YYYY-MM-DD"),
      name: day.format("ddd").toUpperCase(),
      value: 0,
    };
  });

  const porDia = new Map(buckets.map((bucket) => [bucket.key, bucket]));

  for (const fecha of fechas) {
    const key = fecha.slice(0, 10);
    const bucket = porDia.get(key);
    if (bucket) bucket.value += 1;
  }

  return buckets.map(({ name, value }) => ({ name, value }));
};

/** Calcula las métricas semanales a partir de viajes, boletos pagados y gastos. */
export const shapeKpisSemanales = (rows: KpisSemanalesRaw): KpisSemanales => {
  const viajesActivos = rows.viajes.filter(
    (viaje) => viaje.estado !== "CANCELADO"
  );
  const totalAsientos = viajesActivos.reduce(
    (total, viaje) => total + (viaje.buses?.asientos ?? 0),
    0
  );
  const totalVendidos = viajesActivos.reduce(
    (total, viaje) =>
      total +
      (viaje.boletos?.filter((boleto) => boleto.estado === "PAGADO").length ?? 0),
    0
  );

  const viajesConSalidaReal = viajesActivos.filter(
    (viaje) => viaje.salida_real !== null
  );
  const salidasPuntuales = viajesConSalidaReal.filter((viaje) => {
    const minutosTarde =
      (Date.parse(viaje.salida_real as string) - Date.parse(viaje.salida)) /
      60000;
    return minutosTarde <= 15;
  }).length;

  const totalIngresos = rows.boletosPagados.reduce(
    (total, boleto) => total + boleto.precio,
    0
  );
  const totalGastos = rows.gastos.reduce((total, gasto) => total + gasto.monto, 0);
  const utilidadEmpresarial =
    totalIngresos > 0 && rows.gastos.length > 0
      ? ((totalIngresos * COMISION_EMPRESA - totalGastos) / totalIngresos) * 100
      : null;

  return {
    eficienciaOperativa: totalAsientos
      ? (totalVendidos / totalAsientos) * 100
      : null,
    utilidadEmpresarial,
    puntualidadViajes: viajesConSalidaReal.length
      ? (salidasPuntuales / viajesConSalidaReal.length) * 100
      : null,
    viajesCompletados: viajesActivos.length
      ? (viajesActivos.filter((viaje) => viaje.completado_at !== null).length /
          viajesActivos.length) *
        100
      : null,
  };
};
