import type { Rol } from "@/types/auth";
import type { Database } from "@/types/public.types";
import type { AppSessionUser } from "@/shared/auth/session";

/**
 * Shape returned by the `initialize_session()` RPC (sql/05_initialize_session.sql),
 * derived from the generated Supabase types. The RPC identifies the caller with
 * `auth.uid()`; no id is ever sent from the client.
 */
export type InitializeSessionPayload = Pick<
  Database["public"]["Tables"]["usuarios"]["Row"],
  | "id"
  | "email"
  | "nombres"
  | "apellidos"
  | "foto"
  | "rol"
  | "sede_id"
  | "tenant_id"
>;

export type AuthRefreshResult =
  | { ok: true }
  | { ok: false; reason: "unauthenticated" | "denied" | "error" | "stale" };

const ROLES: ReadonlyArray<string> = ["OWNER", "ADMIN", "USER", "GUEST"];

/**
 * The RPC returns `Json`, so its payload is validated at the boundary instead of
 * being trusted as a typed row.
 */
export function toAppUser(payload: unknown): AppSessionUser | null {
  if (typeof payload !== "object" || payload === null) return null;

  const row = payload as Partial<InitializeSessionPayload>;
  if (
    typeof row.id !== "number" ||
    typeof row.email !== "string" ||
    typeof row.nombres !== "string" ||
    typeof row.apellidos !== "string" ||
    typeof row.sede_id !== "number" ||
    typeof row.tenant_id !== "number" ||
    typeof row.rol !== "string" ||
    !ROLES.includes(row.rol)
  ) {
    return null;
  }

  return {
    id: row.id,
    email: row.email,
    nombres: row.nombres,
    apellidos: row.apellidos,
    foto: row.foto ?? "",
    rol: row.rol as Rol,
    sedeId: row.sede_id,
    tenantId: row.tenant_id,
  };
}
