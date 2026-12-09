import { apiDone, apiOk } from "@/lib/supabase/shapes";

import type {
  ViajeCompleto,
  ViajeCompletoRow,
  ViajeConRelaciones,
  ViajeDia,
  ViajeDiaCompleto,
  ViajeListado,
  ViajePublico,
} from "./types";

/**
 * PostgREST devuelve las relaciones con el nombre de tabla en minúscula y alias
 * singular (`ruta`, `bus`); ya coinciden con la forma que consume la UI, así que
 * aquí sólo se aplican los defaults (`?? []`).
 */
export function toViajeListado(row: ViajeConRelaciones): ViajeListado {
  return {
    ...row,
    boletos: row.boletos ?? [],
    encomiendas: row.encomiendas ?? [],
  };
}

export function toViajeCompleto(row: ViajeCompletoRow): ViajeCompleto {
  return {
    ...row,
    boletos: row.boletos ?? [],
    encomiendas: row.encomiendas ?? [],
    conductores: row.conductores ?? [],
  };
}

export function toViajeDiaCompleto(row: ViajeCompletoRow): ViajeDiaCompleto {
  return {
    ...row,
    boletos: row.boletos ?? [],
    encomiendas: row.encomiendas ?? [],
  };
}

export const toViajePublico = (row: ViajeConRelaciones): ViajePublico => ({
  id: row.id,
  salida: row.salida,
  estado: row.estado,
  tarifas: row.tarifas,
  ruta: row.ruta,
  bus: row.bus,
  boletos: row.boletos ?? [],
});

export const toViajeDia = (row: ViajeConRelaciones): ViajeDia => ({
  id: row.id,
  salida: row.salida,
  tarifas: row.tarifas,
  ruta: row.ruta,
  bus: row.bus,
  boletos: row.boletos ?? [],
});

export const shapeViajesPage = (page: {
  rows: ViajeConRelaciones[];
  total: number;
}) => ({
  status: "success" as const,
  response: page.rows.map(toViajeListado),
  total: page.total,
});

export const shapeViaje = (row: ViajeConRelaciones | null) =>
  apiOk(row ? toViajePublico(row) : null);

export const shapeViajeCompleto = (row: ViajeCompletoRow | null) =>
  apiOk(row ? toViajeCompleto(row) : null);

export const shapeViajesPorFecha = (rows: ViajeConRelaciones[]) =>
  apiOk(rows.map(toViajeDia));

export const shapeViajesPorFechaCompleto = (rows: ViajeCompletoRow[]) =>
  apiOk(rows.map(toViajeDiaCompleto));

export const createdViaje = () => apiDone("Viaje creado");
export const updatedViaje = () => apiDone("Viaje actualizado");
export const deletedViaje = () => apiDone("Viaje eliminado");
