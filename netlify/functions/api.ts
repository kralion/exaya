/**
 * Superficie pública sin sesión (sólo lecturas).
 *
 * Estas operaciones no pueden ir por PostgREST desde el navegador porque `anon` no tiene
 * grants en `public` (§5.1 del plan) y el sitio público no debe poder listar tablas
 * completas. La proyección de `viajes` es reducida, sin datos de pasajeros. Las compras y
 * registros van por PostgREST con la sesión del usuario: aquí no se escribe nada.
 *
 * Las respuestas mantienen el sobre `{ status, response }` que devolvían los procedures
 * de tRPC, para que el cliente sólo cambie de transporte y no de forma.
 */
import { createClient } from "@supabase/supabase-js";

import { facturacion } from "../lib/facturacion/router";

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
  "id,salida,estado,tarifas,rutas(ciudad_origen,ciudad_destino),buses(placa,asientos,foto),boletos(id,asiento,estado,codigo,metodo_pago)";

type ViajePublico = {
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

/** `ruta`/`bus` no son null: `ruta_id`/`bus_id` son NOT NULL en `viajes`. */
const toPublico = (row: unknown): ViajePublico => {
  const { rutas, buses, boletos, ...viaje } = row as {
    rutas: ViajePublico["ruta"];
    buses: ViajePublico["bus"];
    boletos: ViajePublico["boletos"];
  } & Omit<ViajePublico, "ruta" | "bus" | "boletos">;

  return { ...viaje, ruta: rutas, bus: buses, boletos: boletos ?? [] };
};

async function elViaje(id: string) {
  const { data, error } = await db()
    .from("viajes")
    .select(SELECT_PUBLICO)
    .eq("id", id)
    .maybeSingle();

  if (error) return fail("UNKNOWN", error.message);
  return ok(data ? toPublico(data) : null);
}

async function losAsientos(viajeId: string, estado: string) {
  const { data, error } = await db()
    .from("boletos")
    .select("id,asiento,estado")
    .eq("estado", estado)
    .eq("viaje_id", viajeId);

  if (error) return fail("UNKNOWN", error.message);
  return ok(data);
}

async function elRastreo(codigo: string) {
  const { data, error } = await db()
    .from("encomiendas")
    .select("*,viajes(*,rutas(*))")
    .eq("codigo_rastreo", codigo)
    .limit(1)
    .maybeSingle();

  if (error) return fail("UNKNOWN", error.message);
  if (!data) return ok(null);

  const { viajes, ...encomienda } = data as Record<string, unknown> & {
    viajes?: (Record<string, unknown> & { rutas?: unknown }) | null;
  };

  return ok({
    ...encomienda,
    viaje: viajes ? { ...viajes, ruta: viajes.rutas ?? null } : null,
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

  if (
    segments[0] === "encomiendas" &&
    segments[1] === "rastreo" &&
    segments[2]
  ) {
    return elRastreo(decodeURIComponent(segments[2]));
  }

  // Facturación electrónica: verifica la sesión y habla con Nubefact por la
  // empresa, así que el token del proveedor nunca llega al navegador.
  if (segments[0] === "facturacion") {
    return facturacion(request, segments.slice(1));
  }

  return fail("NOT_FOUND", "Ruta no encontrada");
};

export const config = { path: "/api/*" };
