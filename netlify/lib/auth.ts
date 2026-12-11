import { serviceClient } from "./supabase";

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

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

export function fail(code: AppErrorCode, message: string) {
  return json({ code, message }, STATUS[code]);
}

export class ReportError extends Error {
  readonly code: AppErrorCode;
  constructor(code: AppErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = "ReportError";
  }
}

export type Perfil = {
  id: number;
  rol: string;
  tenant_id: number;
  nombres: string | null;
  apellidos: string | null;
};

/** Verifica la sesión (Authorization: Bearer <access_token>) y devuelve el perfil. */
export async function caller(request: Request): Promise<Perfil> {
  const header = request.headers.get("Authorization");
  const token = header?.replace(/^Bearer\s+/i, "");
  if (!token) throw new ReportError("UNAUTHORIZED", "Falta el token de sesión");

  const db = serviceClient();

  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) {
    throw new ReportError(
      "UNAUTHORIZED",
      "Tu sesión expiró. Vuelve a iniciar sesión."
    );
  }

  const { data: perfil, error: perfilError } = await db
    .from("usuarios")
    .select("id,rol,tenant_id,nombres,apellidos")
    .eq("id_auth", data.user.id)
    .maybeSingle();

  if (perfilError) throw new ReportError("UNKNOWN", perfilError.message);
  if (!perfil) throw new ReportError("FORBIDDEN", "El usuario no existe");

  return perfil as Perfil;
}

/**
 * Solo administradores de la empresa pueden exportar reportes (decisión #4 del
 * PROPOSED-EXPORTS.md). En esta app `OWNER` y `ADMIN` son el mismo nivel
 * (ver `src/lib/auth/roles.ts` → `esAdministrador`).
 */
export function requireReportes(perfil: Perfil): Perfil {
  if (perfil.rol !== "ADMIN" && perfil.rol !== "OWNER") {
    throw new ReportError(
      "FORBIDDEN",
      "No tienes permisos para exportar reportes"
    );
  }
  return perfil;
}
