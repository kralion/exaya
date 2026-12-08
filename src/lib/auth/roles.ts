import type { Rol } from "@/types/auth";

/**
 * Quién administra la empresa.
 *
 * `OWNER` es el que creó la empresa en el signup; `ADMIN` es un administrador que él
 * nombró. Para efectos de permisos dentro de la empresa son lo mismo: el dueño no es un
 * caso aparte, solo es el primero.
 *
 * El aislamiento entre empresas no depende de esto: eso lo aplica RLS con
 * `current_tenant_id()`.
 */
export const esAdministrador = (
  rol: Rol | string | null | undefined
): boolean => rol === "OWNER" || rol === "ADMIN";
