import { serviceClient } from "./supabase";

/** Códigos estables de error del API: `{ code, message }` y su status HTTP. */
export type AppErrorCode =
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

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

export function fail(code: AppErrorCode, message: string) {
  return json({ code, message }, STATUS[code]);
}

/** Lo lanzan las ramas del API y el dispatch lo convierte en respuesta. */
export class ApiError extends Error {
  readonly code: AppErrorCode;

  constructor(code: AppErrorCode, message: string) {
    super(message);
    this.name = "ApiError";
    this.code = code;
  }
}

export type Perfil = {
  id: number;
  rol: string;
  tenant_id: number;
  nombres: string | null;
  apellidos: string | null;
};

/**
 * Verifica la sesión (`Authorization: Bearer <access_token>`) y devuelve el perfil.
 *
 * Mismo mecanismo que `supabase/functions/admin`: `auth.getUser(token)` y el
 * perfil en `usuarios`. La función corre con service role, así que cada consulta
 * que use este perfil filtra `tenant_id` explícitamente.
 */
export async function caller(request: Request): Promise<Perfil> {
  const header = request.headers.get("Authorization");
  const token = header?.replace(/^Bearer\s+/i, "");
  if (!token) throw new ApiError("UNAUTHORIZED", "Falta el token de sesión");

  const db = serviceClient();

  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) {
    throw new ApiError(
      "UNAUTHORIZED",
      "Tu sesión expiró. Vuelve a iniciar sesión."
    );
  }

  const { data: perfil, error: perfilError } = await db
    .from("usuarios")
    .select("id,rol,tenant_id,nombres,apellidos")
    .eq("id_auth", data.user.id)
    .maybeSingle();

  if (perfilError) throw new ApiError("UNKNOWN", perfilError.message);
  if (!perfil) throw new ApiError("FORBIDDEN", "El usuario no existe");

  return perfil as Perfil;
}

/**
 * Solo administradores de la empresa: los exportes (decisión #4 del
 * PROPOSED-EXPORTS.md) y la configuración de facturación son de la empresa. En
 * esta app `OWNER` y `ADMIN` son el mismo nivel (`src/lib/auth/roles.ts`).
 */
export function requireAdmin(perfil: Perfil): Perfil {
  if (perfil.rol !== "ADMIN" && perfil.rol !== "OWNER") {
    throw new ApiError("FORBIDDEN", "No tienes permisos para esta acción.");
  }
  return perfil;
}
