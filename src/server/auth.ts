import type { AppSession } from "@/shared/auth/session";
import { createSupabaseServerClient } from "@/server/supabase/server-client";
import { createSupabaseAdminClient } from "@/server/supabase/admin-client";
import type { Rol } from "@/types/auth";

export type { AppSession };

/**
 * Sesión de servidor para los pocos procedures que quedan (lecturas públicas con service
 * role, `auth.admin`). La app resuelve su sesión en el cliente con `initialize_session()`
 * (`sql/05_initialize_session.sql`).
 *
 * La fila `Usuario` se lee con el cliente de servicio: es la misma consulta que hacía
 * Prisma, sin ORM.
 */
export async function getAppSession(
  req: Request,
  resHeaders: Headers
): Promise<AppSession | null> {
  // Petición anónima: no hay cookie de Supabase, no hace falta ir a la red.
  const cookieHeader = req.headers.get("cookie") ?? "";
  if (!cookieHeader.includes("-auth-token")) {
    return null;
  }

  const supabase = createSupabaseServerClient(req, resHeaders);
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const admin = createSupabaseAdminClient();
  const { data: usuario } = await admin
    .from("Usuario")
    .select(
      "id,email,nombres,apellidos,foto,rol,sedeId,isDeleted,id_auth"
    )
    .eq("id_auth", user.id)
    .maybeSingle();

  if (!usuario || usuario.isDeleted) {
    return null;
  }

  return {
    user: {
      id: usuario.id,
      email: usuario.email,
      nombres: usuario.nombres,
      apellidos: usuario.apellidos,
      rol: usuario.rol as Rol,
      sedeId: usuario.sedeId,
      foto: usuario.foto,
    },
  };
}
