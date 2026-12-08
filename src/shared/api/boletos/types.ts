import type { Database } from "@/types/public.types";

type Tables = Database["public"]["Tables"];

export type Boleto = Tables["Boleto"]["Row"];
export type BoletoEstado = Database["public"]["Enums"]["BoletoEstado"];

/**
 * Relaciones tal como llegan de PostgREST (nombre de tabla).
 *
 * `Viaje.Usuario` es opcional porque no todos los `select` lo piden (la tabla del
 * manifiesto no lo necesita) y, si fuera obligatorio, esos resultados no serían
 * asignables.
 */
export type BoletoConRelaciones = Boleto & {
  Viaje: Tables["Viaje"]["Row"] & {
    Ruta: Tables["Ruta"]["Row"];
    Usuario: Tables["Usuario"]["Row"] & { Sede: Tables["Sede"]["Row"] };
  };
  Usuario: Tables["Usuario"]["Row"];
};

/** Proyección exacta de `fetchBoletoById` (no es la fila completa). */
export type BoletoDetalle = Pick<
  Boleto,
  | "id"
  | "codigo"
  | "asiento"
  | "destino"
  | "precio"
  | "metodoPago"
  | "estado"
  | "fechaRegistro"
  | "pasajeroDni"
  | "pasajeroNombres"
  | "pasajeroApellidos"
> & {
  viaje: {
    salida: string;
    ruta: Pick<Tables["Ruta"]["Row"], "ciudadOrigen">;
  };
  usuario: {
    nombres: string;
    sede: Pick<Tables["Sede"]["Row"], "agenciaUbicacion">;
  };
};

export type BoletoInput = {
  usuarioId: string;
  viajeId: string;
  asiento: number;
  codigo: string;
  estado: BoletoEstado;
  metodoPago: string;
  pasajeroDni: string;
  pasajeroNombres: string;
  pasajeroApellidos: string;
  precio: number;
  destino: string;
};
