import { serviceClient } from "./supabase";

/**
 * Quién llama, verificado contra el JWT de la sesión.
 *
 * Mismo mecanismo que `supabase/functions/admin`: `auth.getUser(token)` y el
 * perfil en `usuarios`. Como la función corre con service role, cada consulta que
 * use este perfil filtra `tenant_id` explícitamente.
 */
export type AppErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "VALIDATION"
  | "UNKNOWN";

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
  id_auth: string | null;
  tenant_id: number;
};

export async function caller(request: Request): Promise<Perfil> {
  const header = request.headers.get("authorization") ?? "";
  const token = header.replace(/^Bearer\s+/i, "");
  if (!token) throw new ApiError("UNAUTHORIZED", "Falta el token de sesión.");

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
    .select("id,rol,id_auth,tenant_id")
    .eq("id_auth", data.user.id)
    .maybeSingle();

  if (perfilError) throw new ApiError("UNKNOWN", perfilError.message);
  if (!perfil) throw new ApiError("FORBIDDEN", "El usuario no existe.");

  return perfil as Perfil;
}

/** La configuración de facturación es de la empresa: `ADMIN`/`OWNER`. */
export async function requireAdmin(request: Request): Promise<Perfil> {
  const perfil = await caller(request);
  if (perfil.rol !== "ADMIN" && perfil.rol !== "OWNER") {
    throw new ApiError("FORBIDDEN", "No tienes permisos para esta acción.");
  }
  return perfil;
}
