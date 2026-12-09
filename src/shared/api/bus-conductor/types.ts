import type { Database } from "@/types/public.types";

/**
 * Tipos de `bus-conductor`, derivados de la Data API generada.
 * Nada escrito a mano: si cambia una columna, esto falla en el typecheck.
 */
type BusTable = Database["public"]["Tables"]["buses"];
type ConductorTable = Database["public"]["Tables"]["conductores"];

export type Bus = BusTable["Row"];
export type Conductor = ConductorTable["Row"];

/** Lo que pinta la tabla de buses (sin `fecha_registro`, que nadie usa). */
export type BusRow = Pick<Bus, "id" | "placa" | "modelo" | "asientos" | "foto">;

/** Lo que pinta la tabla de conductores. */
export type ConductorRow = Pick<
  Conductor,
  | "id"
  | "nombres"
  | "apellidos"
  | "numero_licencia"
  | "clase_licencia"
  | "disponibilidad"
>;

/**
 * Payload de alta/edición. Sale de `busSchema` / `conductorSchema` (Zod), así que es
 * el mismo `input` que recibían los procedures. `id` lo añade la base (identity).
 */
export type BusInput = Pick<Bus, "placa" | "modelo" | "asientos"> & {
  /** Opcional: si falta, la columna conserva su `DEFAULT` (o no se toca en un update). */
  foto?: string;
};

export type ConductorInput = Pick<
  Conductor,
  | "conductor_dni"
  | "numero_licencia"
  | "nombres"
  | "apellidos"
  | "clase_licencia"
  | "telefono"
  | "disponibilidad"
> & { foto?: string; viaje_id?: number | null };
