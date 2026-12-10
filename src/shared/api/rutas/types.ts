import type { Database } from "@/types/public.types";

type Tables = Database["public"]["Tables"];

/**
 * Types of the `rutas` catalogue, taken straight from the generated Data API types.
 * No duplicate hand-written interfaces: if the column changes, the types fail.
 */
export type Ruta = Tables["rutas"]["Row"];

/** Lo mínimo que pide un `<Select>`; evita arrastrar columnas que nadie usa. */
export type RutaOption = Pick<Ruta, "id" | "ciudad_origen" | "ciudad_destino">;

/** Payload de alta/edición de una ruta. `tenant_id` lo asigna la base desde la sesión. */
export type RutaInput = Pick<
  Ruta,
  | "ciudad_origen"
  | "ciudad_destino"
  | "terminal_origen"
  | "terminal_destino"
  | "duracion_estimada"
>;
