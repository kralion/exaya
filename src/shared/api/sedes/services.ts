import { apiDone, apiOk } from "@/lib/supabase/shapes";

import type { Sede } from "./types";

/**
 * Formas de respuesta iguales a las del router viejo:
 * `getAllSedes` devolvía el arreglo crudo y `getSedeById` devolvía `{status, response}`.
 */
export const shapeSedes = (rows: Sede[]) => rows;

export const shapeSede = (row: Sede | null) => apiOk(row);

export const contadorAjustado = () => apiDone("Contador actualizado");
