import type { Database } from "@/types/public.types";

type SedeTable = Database["public"]["Tables"]["Sede"];

export type Sede = SedeTable["Row"];

/** Los dos contadores que existen. La RPC rechaza cualquier otro nombre. */
export type ContadorSede = "contadorBoletos" | "contadorFacturas";

/** La app solo suma o resta uno; la función de la base también lo exige. */
export type AjusteContador = {
  sedeId: string;
  campo: ContadorSede;
  delta: 1 | -1;
};
