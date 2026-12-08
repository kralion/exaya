import type { Database } from "@/types/public.types";

/**
 * Tipos de `bus-conductor`, derivados de la Data API generada.
 * Nada escrito a mano: si cambia una columna, esto falla en el typecheck.
 */
type BusTable = Database["public"]["Tables"]["Bus"];
type ConductorTable = Database["public"]["Tables"]["Conductor"];

export type Bus = BusTable["Row"];
export type Conductor = ConductorTable["Row"];

/** Lo que pinta la tabla de buses (sin `fechaRegistro`, que nadie usa). */
export type BusRow = Pick<Bus, "id" | "placa" | "modelo" | "asientos" | "foto">;

/** Lo que pinta la tabla de conductores. */
export type ConductorRow = Pick<
  Conductor,
  | "id"
  | "nombres"
  | "apellidos"
  | "numeroLicencia"
  | "claseLicencia"
  | "disponibilidad"
>;

/**
 * Payload de alta/edición. Sale de `busSchema` / `conductorSchema` (Zod), así que es
 * el mismo `input` que recibían los procedures. `id` lo añade `db.ts` al insertar.
 */
export type BusInput = Pick<Bus, "placa" | "modelo" | "asientos"> & {
  /** Opcional: si falta, la columna conserva su `DEFAULT` (o no se toca en un update). */
  foto?: string;
};

export type ConductorInput = Pick<
  Conductor,
  | "conductorDni"
  | "numeroLicencia"
  | "nombres"
  | "apellidos"
  | "claseLicencia"
  | "telefono"
  | "disponibilidad"
> & { foto?: string; viajeId?: string | null };
