import type { Database } from "@/types/public.types";

type Tables = Database["public"]["Tables"];

export type Encomienda = Tables["Encomienda"]["Row"];
export type EncomiendaSerie = Database["public"]["Enums"]["SerieEncomienda"];

/** Relaciones como llegan de PostgREST. */
export type EncomiendaConRelaciones = Encomienda & {
  Viaje: Tables["Viaje"]["Row"] & {
    Ruta: Tables["Ruta"]["Row"];
    Usuario: Tables["Usuario"]["Row"] & { Sede: Tables["Sede"]["Row"] };
  };
  Usuario: Tables["Usuario"]["Row"] & { Sede: Tables["Sede"]["Row"] };
};

/** Lo que pinta la UI: `viaje`/`usuario` en minúscula, como devolvía Prisma. */
export type EncomiendaListado = Omit<
  EncomiendaConRelaciones,
  "Viaje" | "Usuario"
> & {
  viaje: EncomiendaConRelaciones["Viaje"];
  usuario: EncomiendaConRelaciones["Usuario"];
};

export type EncomiendaPage = {
  page: number;
  pageSize: number;
  search?: string;
};

/** La empresa la pone el default de la columna (`current_tenant_id()`), no el formulario. */
export type EncomiendaInput = Omit<
  Encomienda,
  "id" | "numero" | "fechaRecepcion" | "tenantId"
>;

/** Lo que pinta el rastreo público: la encomienda completa + viaje + ruta. */
export type EncomiendaRastreo = Encomienda & {
  viaje: (Tables["Viaje"]["Row"] & { ruta: Tables["Ruta"]["Row"] }) | null;
};
