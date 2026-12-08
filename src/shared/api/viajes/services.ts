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
 * `Ruta`/`Bus`/`Boleto`/`Encomienda`/`Conductor` (nombre de tabla, como los devuelve
 * PostgREST) → `ruta`/`bus`/`boletos`/`encomiendas`/`conductores` (como los devolvía
 * Prisma). Es el único cambio de forma de toda la migración de viajes, y vive aquí para
 * que ningún componente lo sepa.
 */
export function toViajeListado(row: ViajeConRelaciones): ViajeListado {
  const { Ruta, Bus, Boleto, Encomienda, ...viaje } = row;

  return {
    ...viaje,
    ruta: Ruta,
    bus: Bus,
    boletos: Boleto ?? [],
    encomiendas: Encomienda ?? [],
  };
}

export function toViajeCompleto(row: ViajeCompletoRow): ViajeCompleto {
  const { Ruta, Bus, Boleto, Encomienda, Conductor, ...viaje } = row;

  return {
    ...viaje,
    ruta: Ruta,
    bus: Bus,
    boletos: Boleto ?? [],
    encomiendas: Encomienda ?? [],
    conductores: Conductor ?? [],
  };
}

export function toViajeDiaCompleto(row: ViajeCompletoRow): ViajeDiaCompleto {
  const { Ruta, Bus, Boleto, Encomienda, ...viaje } = row;

  return {
    ...viaje,
    ruta: Ruta,
    bus: Bus,
    boletos: Boleto ?? [],
    encomiendas: Encomienda ?? [],
  };
}

export const toViajePublico = (row: ViajeConRelaciones): ViajePublico => {
  const { Ruta, Bus, Boleto, ...viaje } = row;
  return {
    id: viaje.id,
    salida: viaje.salida,
    estado: viaje.estado,
    tarifas: viaje.tarifas,
    ruta: Ruta,
    bus: Bus,
    boletos: Boleto ?? [],
  };
};

export const toViajeDia = (row: ViajeConRelaciones): ViajeDia => {
  const { Ruta, Bus, Boleto, ...viaje } = row;
  return {
    id: viaje.id,
    salida: viaje.salida,
    tarifas: viaje.tarifas,
    ruta: Ruta,
    bus: Bus,
    boletos: Boleto ?? [],
  };
};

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
