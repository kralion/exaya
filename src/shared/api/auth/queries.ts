import { useMutation } from "@tanstack/react-query";

import type { Database } from "@/types/public.types";
import { apiAdmin } from "@/shared/api/http";

type Enums = Database["public"]["Enums"];

/**
 * Autoregistro de una empresa nueva (tenant).
 *
 * Ya no hay código de invitación: cualquiera puede crear su empresa. Lo que antes cerraba
 * el registro ahora lo cierra el aislamiento: el signup crea la empresa, su primera sede y
 * el usuario con rol `OWNER`, y a partir de ahí todo se filtra por `tenantId`.
 *
 * Necesita la Edge Function `admin` porque crear usuarios de Supabase Auth exige
 * `auth.admin` (service role).
 */
export type SignUpInput = {
  empresaNombre: string;
  empresaSlug: string;
  sedeAgencia: string;
  sedeUbicacion: string;
  serieBoleto: Enums["SerieBoleto"];
  serieFactura: Enums["SerieFactura"];
  email: string;
  password: string;
  nombres: string;
  apellidos: string;
  usuarioDni: string;
  telefono: string;
};

export function useSignUp() {
  return useMutation({
    mutationFn: (input: SignUpInput) =>
      apiAdmin<{ status: string; message: string }>("signup", input),
  });
}
