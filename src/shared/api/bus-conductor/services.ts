import { apiDone, apiOk } from "@/lib/supabase/shapes";

import type { Bus, BusRow, Conductor, ConductorRow } from "./types";

/**
 * Traducción de datos a las formas que la UI ya consumía. Sin lógica de negocio.
 *
 * Los textos de `message` son los mismos del router viejo: los `onSuccess` de los
 * formularios los muestran tal cual.
 */

export const shapeBuses = (rows: BusRow[]) => rows;

export const shapeBus = (row: Bus | null) => apiOk(row);

export const shapeConductores = (rows: ConductorRow[]) => rows;

export const shapeConductor = (row: Conductor | null) => apiOk(row);

export const createdBus = () => apiDone("Bus creado");
export const updatedBus = () => apiDone("Bus actualizado");
export const deletedBus = () => apiDone("Bus eliminado");

export const createdConductor = () => apiDone("Conductor creado exitosamente");
export const updatedConductor = () =>
  apiDone("Conductor actualizado exitosamente");
export const deletedConductor = () =>
  apiDone("Conductor eliminado exitosamente");
