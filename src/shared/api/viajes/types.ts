import type { Database } from "@/types/public.types";

type Tables = Database["public"]["Tables"];
type Functions = Database["public"]["Functions"];

export type Viaje = Tables["viajes"]["Row"];

export type ViajeRuta = Pick<
  Tables["rutas"]["Row"],
  "id" | "ciudad_origen" | "ciudad_destino"
>;

export type ViajeBus = Pick<
  Tables["buses"]["Row"],
  "id" | "placa" | "asientos" | "foto"
>;

export type ViajeBoleto = Pick<
  Tables["boletos"]["Row"],
  "id" | "asiento" | "estado" | "codigo" | "metodo_pago"
>;

export type ViajeEncomienda = Pick<
  Tables["encomiendas"]["Row"],
  "id" | "pagado" | "precio"
>;

/** Lo que devuelve PostgREST: los joins llegan con el nombre de la tabla en minúsculas. */
/** Las relaciones to-one no son null: `ruta_id`/`bus_id` son NOT NULL en la tabla. */
export type ViajeConRelaciones = Viaje & {
  ruta: ViajeRuta;
  bus: ViajeBus;
  boletos: ViajeBoleto[];
  encomiendas: ViajeEncomienda[];
};

/** Igual que el anterior, pero con filas completas y conductores (SELECT_COMPLETO). */
export type ViajeCompletoRow = Omit<
  ViajeConRelaciones,
  "ruta" | "bus" | "boletos" | "encomiendas"
> & {
  ruta: Tables["rutas"]["Row"];
  bus: Tables["buses"]["Row"];
  boletos: Tables["boletos"]["Row"][];
  encomiendas: Tables["encomiendas"]["Row"][];
  conductores: Tables["conductores"]["Row"][];
};

/**
 * Lo que consume la UI: la misma forma que devolvía Prisma
 * (`ruta`, `bus`, `boletos`, `encomiendas` en minúscula). El mapeo vive en
 * `services.ts`, así los componentes no cambian.
 */
export type ViajeListado = Viaje & {
  ruta: ViajeRuta;
  bus: ViajeBus;
  boletos: ViajeBoleto[];
  encomiendas: ViajeEncomienda[];
};

/** Forma devuelta por el RPC `contable_resumen_periodo` (tipos generados por Supabase). */
export type ContableResumenRow = Functions["contable_resumen_periodo"]["Returns"][number];

/** Params del RPC: rango de fechas + filtros opcionales. */
export type ContablePage = {
  desde: string;
  hasta: string;
  ruta_id?: number | null;
  bus_id?: number | null;
  search?: string | null;
};

/** Payload de alta/edición, ya normalizado por `queries.ts`. */
export type ViajeInput = {
  usuario_id: number;
  bus_id: number;
  ruta_id: number;
  salida: string;
  estado: Database["public"]["Enums"]["ViajeEstado"];
  tarifa_general: number;
  tarifas: number[];
  conductores: number[];
};

// ── Lecturas del sitio público y del detalle completo ─────────────────────────

export type ViajePublicoBoleto = Pick<
  Tables["boletos"]["Row"],
  "id" | "asiento" | "estado" | "codigo" | "metodo_pago"
>;

/** Lo que pinta `/boletos` y el mapa de asientos: sin datos de pasajeros. */
export type ViajePublico = Pick<
  Viaje,
  "id" | "salida" | "estado" | "tarifas"
> & {
  ruta: Pick<
    Tables["rutas"]["Row"],
    "ciudad_origen" | "ciudad_destino"
  >;
  bus: Pick<Tables["buses"]["Row"], "asientos" | "foto">;
  boletos: ViajePublicoBoleto[];
};

/** Lo que pinta el calendario público de viajes. */
export type ViajeDia = Pick<Viaje, "id" | "salida" | "tarifas"> & {
  ruta: Pick<
    Tables["rutas"]["Row"],
    "ciudad_origen" | "ciudad_destino"
  >;
  bus: Pick<Tables["buses"]["Row"], "placa" | "asientos">;
  boletos: Pick<Tables["boletos"]["Row"], "id" | "asiento" | "estado">[];
};

/** Manifiesto y formulario de edición: filas completas. */
export type ViajeCompleto = Viaje & {
  ruta: Tables["rutas"]["Row"];
  bus: Tables["buses"]["Row"];
  boletos: Tables["boletos"]["Row"][];
  encomiendas: Tables["encomiendas"]["Row"][];
  conductores: Tables["conductores"]["Row"][];
};

/** Programación del día con pasajeros y encomiendas. */
export type ViajeDiaCompleto = Viaje & {
  ruta: Tables["rutas"]["Row"];
  bus: Tables["buses"]["Row"];
  boletos: Tables["boletos"]["Row"][];
  encomiendas: Tables["encomiendas"]["Row"][];
};

/**
 * Forma pública del viaje: mapa de asientos y calendario de `/boletos`, sin sesión.
 *
 * `ruta`/`bus` no son null porque `ruta_id`/`bus_id` son NOT NULL, y la pantalla del mapa
 * de asientos accede directo (`v.ruta.ciudad_origen`). La arma `/api/shared/viaje/:id`.
 */
export type ViajePublicoApi = {
  id: number;
  salida: string;
  estado: string;
  tarifas: number[] | null;
  ruta: { ciudad_origen: string; ciudad_destino: string };
  bus: { placa: string; asientos: number; foto: string };
  boletos: {
    id: number;
    asiento: number;
    estado: string;
    codigo: string;
    metodo_pago: string;
  }[];
};
