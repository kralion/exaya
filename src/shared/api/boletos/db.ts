import { getSupabase } from "@/lib/supabase/browser";
import { toAppError } from "@/lib/supabase/errors";
import { useAuthStore } from "@/stores/auth";
import type { TablesInsert } from "@/types/public.types";

import type {
  Boleto,
  BoletoConRelaciones,
  BoletoDetalle,
  BoletoInput,
} from "./types";

/**
 * Backend de `boletos` para la app autenticada.
 *
 * El mapa de asientos se arma con el endpoint de sólo lectura
 * `/api/boletos/asientos`: `anon` no tiene grants en `public`, así que esa lectura
 * va con service role (§7). Las escrituras pasan por aquí, con la sesión.
 *
 * `id`, `codigo`, `serie`, `numero` y `sede_id` los asigna la base (identity /
 * trigger). El cliente solo envía los datos del pasajero y el viaje.
 */

const CON_RELACIONES =
  "*,viaje:viajes(*,ruta:rutas(*),usuario:usuarios(*,sede:sedes(*)))";

/**
 * `9xxxxxxxx` → `+519xxxxxxxx`; vacío → `null`.
 *
 * El CHECK de la columna exige E.164 con el `+`, y el formulario sólo pide los
 * 9 dígitos: la conversión va aquí, donde se escribe la fila.
 */
const telefonoE164 = (telefono: string | null | undefined): string | null => {
  const limpio = (telefono ?? "").trim();
  if (!limpio) return null;
  return /^9\d{8}$/.test(limpio) ? `+51${limpio}` : limpio;
};

export async function fetchBoletos(): Promise<BoletoConRelaciones[]> {
  const { data, error } = await getSupabase()
    .from("boletos")
    .select(CON_RELACIONES)
    .order("fecha_registro", { ascending: false });

  if (error) throw toAppError(error);
  return data as unknown as BoletoConRelaciones[];
}

export async function fetchBoletoById(
  id: number
): Promise<BoletoDetalle | null> {
  const { data, error } = await getSupabase()
    .from("boletos")
    .select(
      "id,codigo,asiento,destino,precio,metodo_pago,estado,fecha_registro,pasajero_dni,pasajero_nombres,pasajero_apellidos,pasajero_email,pasajero_telefono,viaje:viajes(salida,ruta:rutas(ciudad_origen)),usuario:usuarios(nombres,sede:sedes(agencia_ubicacion))"
    )
    .eq("id", id)
    .maybeSingle();

  if (error) throw toAppError(error);
  if (!data) return null;

  // `viaje_id`/`usuario_id` son NOT NULL, así que las relaciones siempre existen.
  return {
    ...data,
    viaje: { salida: data.viaje.salida, ruta: data.viaje.ruta },
    usuario: { nombres: data.usuario.nombres, sede: data.usuario.sede },
  };
}

export async function fetchBoletosPorViaje(
  viajeId: number
): Promise<BoletoConRelaciones[]> {
  const { data, error } = await getSupabase()
    .from("boletos")
    .select("*,viaje:viajes(*,ruta:rutas(*)),usuario:usuarios(*)")
    .eq("viaje_id", viajeId)
    .order("asiento");

  if (error) throw toAppError(error);
  return data as unknown as BoletoConRelaciones[];
}

export async function fetchBoletosPorViajeId(
  viajeId: number
): Promise<Boleto[]> {
  const { data, error } = await getSupabase()
    .from("boletos")
    .select("*")
    .eq("viaje_id", viajeId)
    .order("asiento");

  if (error) throw toAppError(error);
  return data;
}

export async function fetchMisBoletos(
  viajeId: number,
  usuarioId: number
): Promise<Boleto[]> {
  const { data, error } = await getSupabase()
    .from("boletos")
    .select("*")
    .eq("viaje_id", viajeId)
    .eq("usuario_id", usuarioId)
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
    .from("boletos")
    .select("fecha_registro")
    .gte("fecha_registro", desde.toISOString().slice(0, 19));

  if (error) throw toAppError(error);
  return data.map((row) => row.fecha_registro);
}

export async function insertBoleto(
  input: BoletoInput
): Promise<{ id: number; codigo: string }> {
  const tenantId = useAuthStore.getState().user?.tenantId;
  const { data, error } = await getSupabase()
    .from("boletos")
    .insert({
      ...input,
      pasajero_telefono: telefonoE164(input.pasajero_telefono),
      tenant_id: tenantId,
    } as TablesInsert<"boletos">)
    .select("id, codigo")
    .single();

  if (error) throw toAppError(error);
  return { id: data.id, codigo: data.codigo };
}

export async function patchBoleto(
  id: number,
  input: BoletoInput
): Promise<void> {
  const { error } = await getSupabase()
    .from("boletos")
    .update({
      ...input,
      pasajero_telefono: telefonoE164(input.pasajero_telefono),
    })
    .eq("id", id);
  if (error) throw toAppError(error);
}

export async function anularBoleto(id: number): Promise<void> {
  const { error } = await getSupabase()
    .from("boletos")
    .update({ estado: "ANULADO" })
    .eq("id", id);
  if (error) throw toAppError(error);
}
