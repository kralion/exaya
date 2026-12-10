import type { Database } from "@/types/public.types";

type Tables = Database["public"]["Tables"];

export type Encomienda = Tables["encomiendas"]["Row"];

/** Relaciones como llegan de PostgREST. */
export type EncomiendaConRelaciones = Encomienda & {
  viaje: Tables["viajes"]["Row"] & {
    ruta: Tables["rutas"]["Row"];
    usuario: Tables["usuarios"]["Row"] & { sede: Tables["sedes"]["Row"] };
  };
  usuario: Tables["usuarios"]["Row"] & { sede: Tables["sedes"]["Row"] };
};

/** Lo que pinta la UI: `viaje`/`usuario` en minúscula, como devolvía Prisma. */
export type EncomiendaListado = Omit<
  EncomiendaConRelaciones,
  "viaje" | "usuario"
> & {
  viaje: EncomiendaConRelaciones["viaje"];
  usuario: EncomiendaConRelaciones["usuario"];
};

export type EncomiendaPage = {
  page: number;
  pageSize: number;
  fecha_envio?: string;
};

/** `id`, `codigo_rastreo`, `numero`, `serie`, `sede_id`, `tenant_id` y `anulado` los asigna la base. */
export type EncomiendaInput = Omit<
  Encomienda,
  | "id"
  | "numero"
  | "serie"
  | "codigo_rastreo"
  | "sede_id"
  | "fecha_recepcion"
  | "tenant_id"
  | "anulado"
>;

/** Lo que pinta el rastreo público: la encomienda completa + viaje + ruta. */
export type EncomiendaRastreo = Encomienda & {
  viaje: (Tables["viajes"]["Row"] & { ruta: Tables["rutas"]["Row"] }) | null;
};
