import { apiDone, apiOk } from "@/lib/supabase/shapes";

import type { Boleto, BoletoConRelaciones, BoletoDetalle } from "./types";

/** Los listados devolvían el arreglo crudo con `viaje`/`usuario` en minúscula. */
export const toBoletoListado = (row: BoletoConRelaciones) => {
  const { Viaje, Usuario, ...boleto } = row;
  return { ...boleto, viaje: Viaje, usuario: Usuario };
};

export const shapeBoletos = (rows: BoletoConRelaciones[]) =>
  rows.map(toBoletoListado);

export const shapeBoleto = (row: BoletoDetalle | null) => apiOk(row);

export const shapeBoletosPorViaje = (rows: BoletoConRelaciones[]) =>
  apiOk(rows.map(toBoletoListado));

export const shapeBoletosPorViajeId = (rows: Boleto[]) => rows;

/**
 * Conteo de los últimos 6 meses (del más viejo al más nuevo), calculado sobre una sola
 * lectura de `fechaRegistro` en vez de las 6 consultas que hacía el router.
 */
export const shapeConteoUltimos6Meses = (fechas: string[]) => {
  const hoy = new Date();
  const meses = Array.from({ length: 6 }, (_, i) => {
    const date = new Date(hoy.getFullYear(), hoy.getMonth() - (5 - i), 1);
    return { year: date.getFullYear(), month: date.getMonth(), total: 0 };
  });

  for (const fecha of fechas) {
    const date = new Date(fecha);
    const bucket = meses.find(
      (m) => m.year === date.getFullYear() && m.month === date.getMonth()
    );
    if (bucket) bucket.total += 1;
  }

  return { status: "success" as const, response: meses.map((m) => m.total) };
};

export const createdBoleto = () => apiDone("Boleto registrado");
export const updatedBoleto = () => apiDone("Boleto actualizado ");
export const deletedBoleto = () => apiDone("Boleto eliminado");
