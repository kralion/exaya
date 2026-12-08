/**
 * Superficie pública sin sesión.
 *
 * Estas operaciones no pueden ir por PostgREST desde el navegador porque `anon` no tiene
 * grants en `public` (§5.1 del plan) y el sitio público no debe poder listar tablas
 * completas. La proyección de `Viaje` es reducida, sin datos de pasajeros.
 *
 * Las respuestas mantienen el sobre `{ status, response }` que devolvían los procedures
 * de tRPC, para que el cliente sólo cambie de transporte y no de forma.
 */
import { createClient } from "@supabase/supabase-js";
import { nanoid } from "nanoid";

type AppErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "VALIDATION"
  | "UNKNOWN";

const STATUS: Record<AppErrorCode, number> = {
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  VALIDATION: 422,
  UNKNOWN: 500,
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

const fail = (code: AppErrorCode, message: string) =>
  json({ code, message }, STATUS[code]);

const supabaseUrl =
  process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL ?? "";
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

const db = () =>
  createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

/** `{ status, response }` como los procedures de tRPC. */
const ok = (response: unknown) => json({ status: "success", response });

const SELECT_PUBLICO =
  "id,salida,estado,tarifas,Ruta(ciudadOrigen,ciudadDestino),Bus(placa,asientos,foto),Boleto(id,asiento,estado,codigo,metodoPago)";

type ViajePublico = {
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

/** `ruta`/`bus` no son null: `rutaId`/`busId` son NOT NULL en `Viaje`. */
const toPublico = (row: unknown): ViajePublico => {
  const { Ruta, Bus, Boleto, ...viaje } = row as {
    Ruta: ViajePublico["ruta"];
    Bus: ViajePublico["bus"];
    Boleto: ViajePublico["boletos"];
  } & Omit<ViajePublico, "ruta" | "bus" | "boletos">;

  return { ...viaje, ruta: Ruta, bus: Bus, boletos: Boleto ?? [] };
};

async function elViaje(id: string) {
  const { data, error } = await db()
    .from("Viaje")
    .select(SELECT_PUBLICO)
    .eq("id", id)
    .maybeSingle();

  if (error) return fail("UNKNOWN", error.message);
  return ok(data ? toPublico(data) : null);
}

async function losAsientos(viajeId: string, estado: string) {
  const { data, error } = await db()
    .from("Boleto")
    .select("id,asiento,estado")
    .eq("estado", estado)
    .eq("viajeId", viajeId);

  if (error) return fail("UNKNOWN", error.message);
  return ok(data);
}

/**
 * Compra anónima.
 *
 * La fila no viene con `tenantId`: lo hereda del viaje. `service_role` ignora RLS, así
 * que aquí el scoping es explícito — si el viaje no existe, no se inserta nada.
 */
async function crearBoleto(input: Record<string, unknown>) {
  const viajeId = typeof input.viajeId === "string" ? input.viajeId : "";
  if (!viajeId) return fail("VALIDATION", "Falta el viaje");

  const { data: viaje, error: viajeError } = await db()
    .from("Viaje")
    .select("id,tenantId")
    .eq("id", viajeId)
    .maybeSingle();

  if (viajeError) return fail("UNKNOWN", viajeError.message);
  if (!viaje) return fail("NOT_FOUND", "El viaje no existe");

  const { id: _id, ...boleto } = input;
  const { error } = await db()
    .from("Boleto")
    .insert({
      ...boleto,
      id: nanoid(),
      tenantId: (viaje as { tenantId: string }).tenantId,
    });

  if (error) return fail("UNKNOWN", error.message);
  return ok({
    status: "success",
    message: `Asiento : ${String(input.asiento)} registrado `,
  });
}

async function elRastreo(codigo: string) {
  const { data, error } = await db()
    .from("Encomienda")
    .select("*,Viaje(*,Ruta(*))")
    .eq("codigoRastreo", codigo)
    .limit(1)
    .maybeSingle();

  if (error) return fail("UNKNOWN", error.message);
  if (!data) return ok(null);

  const { Viaje, ...encomienda } = data as Record<string, unknown> & {
    Viaje?: (Record<string, unknown> & { Ruta?: unknown }) | null;
  };

  return ok({
    ...encomienda,
    viaje: Viaje ? { ...Viaje, ruta: Viaje.Ruta ?? null } : null,
  });
}

async function elDni(dni: string) {
  if (!/^\d{8}$/.test(dni)) {
    return json({
      status: "error",
      help: "El DNI debe tener 8 dígitos",
    });
  }

  const url = process.env.API_RENIEC_URL;
  const token = process.env.API_RENIEC_TOKEN;
  if (!url || !token) {
    return json({ status: "error", help: "Error al validar DNI" });
  }

  try {
    const response = await fetch(`${url}${dni}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (response.status !== 200) {
      return json({ status: "error", help: "DNI no existe" });
    }

    return json({
      status: "success",
      help: "DNI Encontrado",
      data: await response.json(),
    });
  } catch {
    return json({ status: "error", help: "Error al validar DNI" });
  }
}

export default async (request: Request) => {
  if (!supabaseUrl || !serviceRoleKey) {
    return fail("UNKNOWN", "Falta configuración del servidor");
  }

  const { pathname, searchParams } = new URL(request.url);
  // El path configurado es /api/*, así que se quita ese prefijo.
  const path = pathname.replace(/^\/api\/?/, "");
  const segments = path.split("/").filter(Boolean);
  const method = request.method.toUpperCase();

  if (segments[0] === "reniec" && segments[1]) {
    return elDni(segments[1]);
  }

  if (segments[0] === "shared" && segments[1] === "viaje" && segments[2]) {
    return elViaje(segments[2]);
  }

  if (segments[0] === "boletos" && segments[1] === "asientos") {
    const viajeId = searchParams.get("viajeId");
    const estado = searchParams.get("estado");
    if (!viajeId || !estado) {
      return fail("VALIDATION", "Faltan viajeId y estado");
    }
    return losAsientos(viajeId, estado);
  }

  if (segments[0] === "boletos" && !segments[1] && method === "POST") {
    const input = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    if (!input) return fail("VALIDATION", "Cuerpo inválido");
    return crearBoleto(input);
  }

  if (
    segments[0] === "encomiendas" &&
    segments[1] === "rastreo" &&
    segments[2]
  ) {
    return elRastreo(decodeURIComponent(segments[2]));
  }

  return fail("NOT_FOUND", "Ruta no encontrada");
};

export const config = { path: "/api/*" };
