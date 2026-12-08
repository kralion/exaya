import type { Database } from "@/types/public.types";

type Tables = Database["public"]["Tables"];

export type Viaje = Tables["Viaje"]["Row"];

export type ViajeRuta = Pick<
  Tables["Ruta"]["Row"],
  "id" | "ciudadOrigen" | "ciudadDestino"
>;

export type ViajeBus = Pick<
  Tables["Bus"]["Row"],
  "id" | "placa" | "asientos" | "foto"
>;

export type ViajeBoleto = Pick<
  Tables["Boleto"]["Row"],
  "id" | "asiento" | "estado" | "codigo" | "metodoPago"
>;

export type ViajeEncomienda = Pick<
  Tables["Encomienda"]["Row"],
  "id" | "pagado" | "precio"
>;

/** Lo que devuelve PostgREST: los joins llegan con el nombre de la tabla. */
/** Las relaciones to-one no son null: `rutaId`/`busId` son NOT NULL en la tabla. */
export type ViajeConRelaciones = Viaje & {
  Ruta: ViajeRuta;
  Bus: ViajeBus;
  Boleto: ViajeBoleto[];
  Encomienda: ViajeEncomienda[];
};

/** Igual que el anterior, pero con filas completas y conductores (SELECT_COMPLETO). */
export type ViajeCompletoRow = Omit<
  ViajeConRelaciones,
  "Ruta" | "Bus" | "Boleto" | "Encomienda"
> & {
  Ruta: Tables["Ruta"]["Row"];
  Bus: Tables["Bus"]["Row"];
  Boleto: Tables["Boleto"]["Row"][];
  Encomienda: Tables["Encomienda"]["Row"][];
  Conductor: Tables["Conductor"]["Row"][];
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

export type ViajePage = { page: number; pageSize: number; search?: string };

/** Payload de alta/edición, ya normalizado por `queries.ts`. */
export type ViajeInput = {
  usuarioId: string;
  busId: string;
  rutaId: string;
  salida: string;
  estado: Database["public"]["Enums"]["ViajeEstado"];
  tarifaGeneral: number;
  tarifas: number[];
  conductores: string[];
};

// ── Lecturas del sitio público y del detalle completo ─────────────────────────

export type ViajePublicoBoleto = Pick<
  Tables["Boleto"]["Row"],
  "id" | "asiento" | "estado" | "codigo" | "metodoPago"
>;

/** Lo que pinta `/boletos` y el mapa de asientos: sin datos de pasajeros. */
export type ViajePublico = Pick<
  Viaje,
  "id" | "salida" | "estado" | "tarifas"
> & {
  ruta: Pick<Tables["Ruta"]["Row"], "ciudadOrigen" | "ciudadDestino">;
  bus: Pick<Tables["Bus"]["Row"], "asientos" | "foto">;
  boletos: ViajePublicoBoleto[];
};

/** Lo que pinta el calendario público de viajes. */
export type ViajeDia = Pick<Viaje, "id" | "salida" | "tarifas"> & {
  ruta: Pick<Tables["Ruta"]["Row"], "ciudadOrigen" | "ciudadDestino">;
  bus: Pick<Tables["Bus"]["Row"], "placa" | "asientos">;
  boletos: Pick<Tables["Boleto"]["Row"], "id" | "asiento" | "estado">[];
};

/** Manifiesto y formulario de edición: filas completas. */
export type ViajeCompleto = Viaje & {
  ruta: Tables["Ruta"]["Row"];
  bus: Tables["Bus"]["Row"];
  boletos: Tables["Boleto"]["Row"][];
  encomiendas: Tables["Encomienda"]["Row"][];
  conductores: Tables["Conductor"]["Row"][];
};

/** Programación del día con pasajeros y encomiendas. */
export type ViajeDiaCompleto = Viaje & {
  ruta: Tables["Ruta"]["Row"];
  bus: Tables["Bus"]["Row"];
  boletos: Tables["Boleto"]["Row"][];
  encomiendas: Tables["Encomienda"]["Row"][];
};

/**
 * Forma pública del viaje: mapa de asientos y calendario de `/boletos`, sin sesión.
 *
 * `ruta`/`bus` no son null porque `rutaId`/`busId` son NOT NULL, y la pantalla del mapa
 * de asientos accede directo (`v.ruta.ciudadOrigen`). La arma `/api/shared/viaje/:id`.
 */
export type ViajePublicoApi = {
  id: string;
  salida: string;
  estado: string;
  tarifas: number[] | null;
  ruta: { ciudadOrigen: string; ciudadDestino: string };
  bus: { placa: string; asientos: number; foto: string };
  boletos: {
    id: string;
    asiento: number;
    estado: string;
    codigo: string;
    metodoPago: string;
  }[];
};
