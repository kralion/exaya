import { serviceClient } from "../supabase";
import type { Database } from "@/types/public.types";

/**
 * Lecturas y escrituras de entregas, con service role.
 *
 * La función corre con service role (RLS no se aplica), así que **toda** query
 * filtra `tenant_id` explícitamente. `entregas` sólo lo escribe el servidor: el
 * cliente lo lee por `GET /api/entregas/boletos/:id`.
 */
type Tables = Database["public"]["Tables"];

/** La fila del evento del webhook, con su `payload` `jsonb`. */
type EventoInsert = Tables["entrega_eventos"]["Insert"];

export type Entrega = Tables["entregas"]["Row"];

/** Columnas que el servidor escribe al cerrar un intento (o un estado de Meta). */
export type CambiosEntrega = Tables["entregas"]["Update"];

/** Encabezado del correo: la empresa y sus datos fiscales, si los tiene. */
export type Empresa = {
  nombre: string;
  ruc: string | null;
  razon_social: string | null;
  direccion: string | null;
};

/** Un boleto con su viaje, ruta y la agencia que lo vendió. */
export type BoletoEntrega = {
  id: number;
  tenant_id: number;
  codigo: string;
  asiento: number;
  destino: string;
  precio: number;
  metodo_pago: string;
  estado: string;
  fecha_registro: string;
  serie: string;
  numero: number;
  pasajero_dni: string;
  pasajero_nombres: string;
  pasajero_apellidos: string;
  pasajero_email: string | null;
  pasajero_telefono: string | null;
  viaje: {
    salida: string;
    ruta: {
      ciudad_origen: string;
      ciudad_destino: string;
      terminal_origen: string;
      terminal_destino: string;
    };
  };
  sede: { agencia: string; agencia_ubicacion: string } | null;
};

export const EMPRESA_FALLBACK = "Empresa de Transporte";

const SELECT_BOLETO =
  "id,tenant_id,codigo,asiento,destino,precio,metodo_pago,estado," +
  "fecha_registro,serie,numero," +
  "pasajero_dni,pasajero_nombres,pasajero_apellidos,pasajero_email," +
  "pasajero_telefono," +
  "viaje:viajes(salida,ruta:rutas(ciudad_origen,ciudad_destino,terminal_origen,terminal_destino))," +
  "sede:sedes(agencia,agencia_ubicacion)";

/** Boleto del tenant; `null` si no existe o es de otra empresa (nunca un 403). */
export async function boletoDeTenant(
  boletoId: number,
  tenantId: number
): Promise<BoletoEntrega | null> {
  const { data, error } = await serviceClient()
    .from("boletos")
    .select(SELECT_BOLETO)
    .eq("id", boletoId)
    .eq("tenant_id", tenantId)
    .maybeSingle();

  if (error) throw error;
  return data as unknown as BoletoEntrega | null;
}

/** Empresa del tenant con sus datos fiscales, para el encabezado del correo. */
export async function empresaDeTenant(tenantId: number): Promise<Empresa> {
  const db = serviceClient();
  const [empresa, facturacion] = await Promise.all([
    db.from("empresas").select("nombre").eq("id", tenantId).maybeSingle(),
    db
      .from("empresa_facturacion")
      .select("ruc,razon_social,direccion")
      .eq("tenant_id", tenantId)
      .maybeSingle(),
  ]);

  if (empresa.error) throw empresa.error;
  if (facturacion.error) throw facturacion.error;

  return {
    nombre: (empresa.data?.nombre as string | undefined) ?? EMPRESA_FALLBACK,
    ruc: (facturacion.data?.ruc as string | undefined) ?? null,
    razon_social:
      (facturacion.data?.razon_social as string | undefined) ?? null,
    direccion: (facturacion.data?.direccion as string | undefined) ?? null,
  };
}

/** Último intento del boleto por canal: decide si se envía, se reenvía o se espera. */
export async function ultimaEntrega(
  boletoId: number,
  canal: string
): Promise<Entrega | null> {
  const { data, error } = await serviceClient()
    .from("entregas")
    .select("*")
    .eq("boleto_id", boletoId)
    .eq("canal", canal)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data as Entrega | null;
}

/**
 * `n` de la clave de idempotencia: envíos aceptados + 1.
 *
 * Un reintento vuelve a calcular el mismo `n` (la fila no llegó a `ENVIADO`), así
 * que repite la clave y el proveedor no duplica; sólo un "Reenviar" explícito
 * sube a `n + 1`.
 */
export async function siguienteClaveIdempotencia(
  boletoId: number,
  canal: string
): Promise<number> {
  const { count, error } = await serviceClient()
    .from("entregas")
    .select("id", { count: "exact", head: true })
    .eq("boleto_id", boletoId)
    .eq("canal", canal)
    .in("estado", ["ENVIADO", "ENTREGADO"]);

  if (error) throw error;
  return (count ?? 0) + 1;
}

/** Intentos ya hechos con esa clave, para `entregas.intentos`. */
export async function intentosDeClave(
  boletoId: number,
  canal: string,
  clave: string
): Promise<number> {
  const { count, error } = await serviceClient()
    .from("entregas")
    .select("id", { count: "exact", head: true })
    .eq("boleto_id", boletoId)
    .eq("canal", canal)
    .eq("idempotency_key", clave);

  if (error) throw error;
  return (count ?? 0) + 1;
}

/**
 * Inserta la fila `PENDIENTE` **antes** de llamar al proveedor: si el proceso
 * muere, queda una fila visible en vez de un envío silencioso.
 */
export async function crearEntrega(fila: {
  tenant_id: number;
  boleto_id: number;
  canal: string;
  destinatario: string;
  idempotency_key: string;
  intentos: number;
  /** El proveedor del canal; sin él la columna queda en su `default`. */
  proveedor?: string;
}): Promise<Entrega> {
  const { data, error } = await serviceClient()
    .from("entregas")
    .insert(fila)
    .select("*")
    .single();

  if (error) throw error;
  return data as Entrega;
}

export async function actualizarEntrega(
  id: number,
  campos: Tables["entregas"]["Update"]
): Promise<Entrega> {
  const { data, error } = await serviceClient()
    .from("entregas")
    .update({ ...campos, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw error;
  return data as Entrega;
}

/** Historial del boleto, del más nuevo al más viejo. */
export async function entregasDeBoleto(
  boletoId: number,
  tenantId: number
): Promise<Entrega[]> {
  const { data, error } = await serviceClient()
    .from("entregas")
    .select("*")
    .eq("boleto_id", boletoId)
    .eq("tenant_id", tenantId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });

  if (error) throw error;
  return (data ?? []) as Entrega[];
}

/** Guarda el correo en el boleto para que el siguiente envío venga con el campo. */
export async function guardarEmailBoleto(
  boletoId: number,
  tenantId: number,
  email: string
): Promise<void> {
  const { error } = await serviceClient()
    .from("boletos")
    .update({ pasajero_email: email })
    .eq("id", boletoId)
    .eq("tenant_id", tenantId);

  if (error) throw error;
}

// ── WhatsApp (Kapso) ─────────────────────────────────────────────────────────

/** Ajustes de WhatsApp del tenant: `null` si la empresa no tiene fila todavía. */
export type ConfiguracionWhatsapp = {
  tenant_id: number;
  activo: boolean;
  phone_number_id: string | null;
  numero_remitente: string | null;
  enviar_automaticamente: boolean;
  plantilla: string;
  idioma: string;
};

/** Lo único que sale de `empresa_whatsapp_secreto`: nunca la fila completa. */
export type CredencialesWhatsapp = { apiKey: string; phoneNumberId: string };

export async function configuracionWhatsapp(
  tenantId: number
): Promise<ConfiguracionWhatsapp | null> {
  const { data, error } = await serviceClient()
    .from("empresa_whatsapp")
    .select("*")
    .eq("tenant_id", tenantId)
    .maybeSingle();

  if (error) throw error;
  return (data ?? null) as ConfiguracionWhatsapp | null;
}

/**
 * Clave y número remitente: la fila del tenant gana y, sin ella, el número
 * compartido del MVP (`KAPSO_API_KEY` + `KAPSO_PHONE_NUMBER_ID`). Una `api_key`
 * vacía también significa "usa la del entorno", así que el modo compartido es una
 * fila con credenciales nulas y no un caso aparte.
 */
export async function credencialesWhatsapp(
  tenantId: number
): Promise<CredencialesWhatsapp | null> {
  const db = serviceClient();
  const [configuracion, secreto] = await Promise.all([
    db
      .from("empresa_whatsapp")
      .select("phone_number_id")
      .eq("tenant_id", tenantId)
      .maybeSingle(),
    db
      .from("empresa_whatsapp_secreto")
      .select("api_key")
      .eq("tenant_id", tenantId)
      .maybeSingle(),
  ]);

  if (configuracion.error) throw configuracion.error;
  if (secreto.error) throw secreto.error;

  // Una clave vacía en la fila cae al entorno; el `??` no la atraparía.
  const apiKey =
    (secreto.data?.api_key as string | null | undefined)?.trim() ||
    process.env.KAPSO_API_KEY ||
    "";
  const phoneNumberId =
    (configuracion.data?.phone_number_id as string | null | undefined)?.trim() ||
    process.env.KAPSO_PHONE_NUMBER_ID ||
    "";

  return apiKey && phoneNumberId ? { apiKey, phoneNumberId } : null;
}

/** Guarda el celular en el boleto para que el siguiente envío venga con el campo. */
export async function guardarTelefonoBoleto(
  boletoId: number,
  tenantId: number,
  telefono: string
): Promise<void> {
  const { error } = await serviceClient()
    .from("boletos")
    .update({ pasajero_telefono: telefono })
    .eq("id", boletoId)
    .eq("tenant_id", tenantId);

  if (error) throw error;
}

/** Entrega por wamid: el webhook de estados llega por el `message.id` de Meta. */
export async function entregaPorWamid(wamid: string): Promise<Entrega | null> {
  const { data, error } = await serviceClient()
    .from("entregas")
    .select("*")
    .eq("proveedor_mensaje_id", wamid)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data as Entrega | null;
}

/**
 * Registra el evento del webhook y avisa si ya estaba.
 *
 * `false` cuando `X-Idempotency-Key` choca con el `unique` (`23505`): Kapso
 * reintenta a los 10 s y a los 40 s, y ese reintento contesta `200` sin volver a
 * mover la fila. Nunca se deduplica por `message.id`: `delivered`, `read` y
 * `failed` del mismo mensaje lo comparten.
 */
export async function registrarEvento(evento: {
  idempotencia: string;
  evento: string;
  proveedor_mensaje_id: string | null;
  entrega_id: number | null;
  payload: unknown;
}): Promise<boolean> {
  // El payload es el JSON tal como llegó; `jsonb` no acepta `unknown`.
  const payload = evento.payload as EventoInsert["payload"];

  const { error } = await serviceClient()
    .from("entrega_eventos")
    .insert({ ...evento, payload });

  if (!error) return true;
  if (error.code === "23505") return false;
  throw error;
}
