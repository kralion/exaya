import type { Rol } from "@/types/auth";

export type AppSessionUser = {
  id: string;
  email: string;
  nombres: string;
  apellidos: string;
  rol: Rol;
  sedeId: string;
  foto: string;
  /** Empresa a la que pertenece el usuario. La base la aplica en cada policy. */
  tenantId: string;
};

/** Same shape previously carried by NextAuth JWT/session. */
export type AppSession = { user: AppSessionUser } | null;
