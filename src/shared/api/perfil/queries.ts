import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationOptions,
} from "@tanstack/react-query";

import { getSupabase } from "@/lib/supabase/browser";
import { toAppError } from "@/lib/supabase/errors";
import { qk } from "@/lib/supabase/keys";
import { apiAdmin } from "@/shared/api/http";
import { apiDone, apiOk } from "@/lib/supabase/shapes";
import { useAuthStore } from "@/stores/auth";
import type { Database } from "@/types/public.types";

type Usuario = Database["public"]["Tables"]["Usuario"]["Row"];
type Sede = Database["public"]["Tables"]["Sede"]["Row"];

/**
 * `id_auth` queda fuera a propósito: no lo necesita la UI y, si se revoca el privilegio
 * de esa columna, un `select("*")` dejaría de funcionar. Todas las lecturas de `Usuario`
 * llevan lista explícita.
 */
export const USUARIO_COLUMNS =
  "id,email,nombres,apellidos,usuarioDni,telefono,foto,rol,sedeId,isDeleted";

export type Perfil = Usuario & { sede: Sede };

const currentUsuarioId = () => useAuthStore.getState().user?.id ?? "";

/** Perfil propio (`getMiPerfil`). */
export function useMiPerfil() {
  const usuarioId = useAuthStore((state) => state.user?.id ?? "");

  return useQuery({
    queryKey: qk.perfil.me(usuarioId),
    queryFn: async () => {
      const { data, error } = await getSupabase()
        .from("Usuario")
        .select(`${USUARIO_COLUMNS},Sede(*)`)
        .eq("id", usuarioId)
        .maybeSingle();

      if (error) throw toAppError(error);
      if (!data) return apiOk(null);

      const { Sede, ...usuario } = data as Usuario & { Sede: Sede };
      return apiOk({ ...usuario, sede: Sede as Sede } as Perfil);
    },
    enabled: Boolean(usuarioId),
  });
}

export type UpdatePerfilInput = {
  nombres: string;
  apellidos: string;
  telefono: string;
  foto?: string;
};

export type UpdatePerfilResult = { status: "success"; message: string };

export function useUpdateMiPerfil(
  options?: UseMutationOptions<UpdatePerfilResult, Error, UpdatePerfilInput>
) {
  const queryClient = useQueryClient();

  return useMutation({
    ...options,
    mutationFn: async (input: UpdatePerfilInput) => {
      const { error } = await getSupabase()
        .from("Usuario")
        .update(input)
        .eq("id", currentUsuarioId());

      if (error) throw toAppError(error);
      return apiDone("Perfil actualizado exitosamente");
    },
    onSuccess: async (data, variables, context) => {
      await queryClient.invalidateQueries({ queryKey: qk.perfil.all });
      await options?.onSuccess?.(data, variables, context);
    },
  });
}

type CambiarPasswordInput = {
  currentPassword: string;
  newPassword: string;
};

/**
 * Reemplaza `perfil.cambiarPassword`.
 *
 * Sigue en el servidor (Edge Function `admin`) porque verifica la contraseña actual
 * iniciando sesión y luego la cambia con `auth.admin.updateUserById`.
 */
export function useCambiarPassword(
  options?: UseMutationOptions<
    { status: string; message: string },
    unknown,
    CambiarPasswordInput
  >
) {
  return useMutation({
    mutationFn: (input: CambiarPasswordInput) =>
      apiAdmin<{ status: string; message: string }>("password.change", input),
    ...options,
  });
}
