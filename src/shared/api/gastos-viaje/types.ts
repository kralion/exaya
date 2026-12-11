import type { Database, TablesInsert, TablesUpdate } from "@/types/public.types";

export type GastoViaje = Database["public"]["Tables"]["gastos_viaje"]["Row"];

/** Categorías de gasto soportadas por el módulo. La columna `categoria` es `text`
 *  sin `CHECK` en la base de datos, por lo que la app es la fuente de verdad de los
 *  valores válidos. Estos valores se convierten en columnas del exportador
 *  contable (`PROPOSED-EXPORTS.md`). */
export const GASTO_CATEGORIAS = {
  COMBUSTIBLE: "COMBUSTIBLE",
  PEAJES: "PEAJES",
  MANTENIMIENTO: "MANTENIMIENTO",
  SALARIO_CONDUCTOR: "SALARIO_CONDUCTOR",
  VARIOS: "VARIOS",
} as const;

export type GastoCategoria = (typeof GASTO_CATEGORIAS)[keyof typeof GASTO_CATEGORIAS];

/** Payload de alta de un gasto. `tenant_id` y `created_at` los rellena la base. */
export type GastoInsert = Omit<
  TablesInsert<"gastos_viaje">,
  "id" | "tenant_id" | "created_at"
>;

/** Payload de edición de un gasto. Se conserva `fecha_gasto` a menos que se envíe.
 *  `Omit<..., "id">` porque el `Update` generado trae `id?: never` y chocaría con
 *  el `id` que transporta la mutación. */
export type GastoUpdate = Omit<TablesUpdate<"gastos_viaje">, "id">;
