import { getSupabase } from "@/lib/supabase/browser";
import { toAppError } from "@/lib/supabase/errors";
import { newId } from "@/lib/supabase/ids";

import type {
  Boleto,
  BoletoConRelaciones,
  BoletoDetalle,
  BoletoInput,
} from "./types";

/**
 * Backend de `boletos` para la app autenticada.
 *
 * Quedan fuera de aquí (siguen en el servidor) las operaciones que usan el sitio
 * público sin sesión: `createBoleto`, `getBoletosByStatusAndViajeId` y el mapa de
 * asientos anónimo. `anon` no tiene grants, así que esas van con service role (§7).
 */

const CON_RELACIONES = "*,Viaje(*,Ruta(*),Usuario(*,Sede(*)))";

export async function fetchBoletos(): Promise<BoletoConRelaciones[]> {
  const { data, error } = await getSupabase()
    .from("Boleto")
    .select(CON_RELACIONES)
    .order("fechaRegistro", { ascending: false });

  if (error) throw toAppError(error);
  return data as unknown as BoletoConRelaciones[];
}

export async function fetchBoletoById(
  id: string
): Promise<BoletoDetalle | null> {
  const { data, error } = await getSupabase()
    .from("Boleto")
    .select(
      "id,codigo,asiento,destino,precio,metodoPago,estado,fechaRegistro,pasajeroDni,pasajeroNombres,pasajeroApellidos,Viaje(salida,Ruta(ciudadOrigen)),Usuario(nombres,Sede(agenciaUbicacion))"
    )
    .eq("id", id)
    .maybeSingle();

  if (error) throw toAppError(error);
  if (!data) return null;

  // `viajeId`/`usuarioId` son NOT NULL, así que las relaciones siempre existen.
  return {
    ...data,
    viaje: { salida: data.Viaje.salida, ruta: data.Viaje.Ruta },
    usuario: { nombres: data.Usuario.nombres, sede: data.Usuario.Sede },
  };
}

export async function fetchBoletosPorViaje(
  viajeId: string
): Promise<BoletoConRelaciones[]> {
  const { data, error } = await getSupabase()
    .from("Boleto")
    .select("*,Viaje(*,Ruta(*)),Usuario(*)")
    .eq("viajeId", viajeId)
    .order("asiento");

  if (error) throw toAppError(error);
  return data as unknown as BoletoConRelaciones[];
}

export async function fetchBoletosPorViajeId(
  viajeId: string
): Promise<Boleto[]> {
  const { data, error } = await getSupabase()
    .from("Boleto")
    .select("*")
    .eq("viajeId", viajeId)
    .order("asiento");

  if (error) throw toAppError(error);
  return data;
}

export async function fetchMisBoletos(
  viajeId: string,
  usuarioId: string
): Promise<Boleto[]> {
  const { data, error } = await getSupabase()
    .from("Boleto")
    .select("*")
    .eq("viajeId", viajeId)
    .eq("usuarioId", usuarioId)
    .eq("estado", "PAGADO")
    .order("asiento");

  if (error) throw toAppError(error);
  return data;
}

/** Solo fechas: el conteo por mes se hace en `services.ts` con una sola petición. */
export async function fetchFechasUltimos6Meses(): Promise<string[]> {
  const desde = new Date();
  desde.setMonth(desde.getMonth() - 5, 1);

  const { data, error } = await getSupabase()
    .from("Boleto")
    .select("fechaRegistro")
    .gte("fechaRegistro", desde.toISOString().slice(0, 19));

  if (error) throw toAppError(error);
  return data.map((row) => row.fechaRegistro);
}

export async function insertBoleto(input: BoletoInput): Promise<void> {
  const { error } = await getSupabase()
    .from("Boleto")
    .insert({ ...input, id: newId() });

  if (error) throw toAppError(error);
}

export async function patchBoleto(
  id: string,
  input: BoletoInput
): Promise<void> {
  const { error } = await getSupabase()
    .from("Boleto")
    .update(input)
    .eq("id", id);
  if (error) throw toAppError(error);
}

export async function removeBoleto(id: string): Promise<void> {
  const { error } = await getSupabase().from("Boleto").delete().eq("id", id);
  if (error) throw toAppError(error);
}
