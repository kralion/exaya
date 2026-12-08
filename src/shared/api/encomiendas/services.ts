import { apiDone, apiOk } from "@/lib/supabase/shapes";

import type { EncomiendaConRelaciones, EncomiendaListado } from "./types";

/** `Viaje`/`Usuario` → `viaje`/`usuario` (la forma que consumía la UI). */
export const toEncomiendaListado = (
  row: EncomiendaConRelaciones
): EncomiendaListado => {
  const { Viaje, Usuario, ...encomienda } = row;
  return { ...encomienda, viaje: Viaje, usuario: Usuario };
};

export const shapeEncomiendasPage = (page: {
  rows: EncomiendaConRelaciones[];
  total: number;
}) => ({
  status: "success" as const,
  response: page.rows.map(toEncomiendaListado),
  total: page.total,
});

export const shapeEncomiendas = (rows: EncomiendaConRelaciones[]) =>
  rows.map(toEncomiendaListado);

export const shapeEncomienda = (row: EncomiendaConRelaciones | null) =>
  apiOk(row ? toEncomiendaListado(row) : null);

/** Conteo de los últimos 6 meses, del más viejo al más nuevo. */
export const shapeConteoEncomiendas6Meses = (fechas: string[]) => {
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

export const createdEncomienda = () => apiDone("Encomienda Registrada");
export const updatedEncomienda = () => apiDone("Cambios Guardados");
export const updatedEstadoEncomienda = () =>
  apiDone("Estado de la encomienda actualizado");
export const deletedEncomienda = () => apiDone("Encomienda eliminada");
