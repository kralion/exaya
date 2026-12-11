import type { GastoViaje } from "./types";

/** Formatea un gasto para la UI (por ahora es una passthrough; aquí se
 *  centralizan transformaciones de presentación si hicieran falta). */
export const shapeGasto = (gasto: GastoViaje) => gasto;

export const shapeGastos = (gastos: GastoViaje[]) => gastos.map(shapeGasto);
