import type { Database } from "@/types/public.types";

type Tables = Database["public"]["Tables"];

export type Boleto = Tables["boletos"]["Row"];
export type BoletoEstado = Database["public"]["Enums"]["BoletoEstado"];

/**
 * Relaciones tal como llegan de PostgREST (nombre de tabla en minúsculas).
 *
 * `viaje.usuario` es opcional porque no todos los `select` lo piden (la tabla del
 * manifiesto no lo necesita) y, si fuera obligatorio, esos resultados no serían
 * asignables.
 */
export type BoletoConRelaciones = Boleto & {
  viaje: Tables["viajes"]["Row"] & {
    ruta: Tables["rutas"]["Row"];
    usuario: Tables["usuarios"]["Row"] & { sede: Tables["sedes"]["Row"] };
  };
  usuario: Tables["usuarios"]["Row"];
};

/** Proyección exacta de `fetchBoletoById` (no es la fila completa). */
export type BoletoDetalle = Pick<
  Boleto,
  | "id"
  | "codigo"
  | "asiento"
  | "destino"
  | "precio"
  | "metodo_pago"
  | "estado"
  | "fecha_registro"
  | "pasajero_dni"
  | "pasajero_nombres"
  | "pasajero_apellidos"
  | "pasajero_email"
  | "pasajero_telefono"
> & {
  viaje: {
    salida: string;
    ruta: Pick<Tables["rutas"]["Row"], "ciudad_origen">;
  };
  usuario: {
    nombres: string;
    sede: Pick<Tables["sedes"]["Row"], "agencia_ubicacion">;
  };
};

export type BoletoInput = {
  usuario_id: number;
  viaje_id: number;
  asiento: number;
  estado: BoletoEstado;
  metodo_pago: string;
  pasajero_dni: string;
  pasajero_nombres: string;
  pasajero_apellidos: string;
  pasajero_email?: string | null;
  pasajero_telefono?: string | null;
  precio: number;
  destino: string;
};
