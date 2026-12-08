import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { getSupabase } from "@/lib/supabase/browser";
import { toAppError } from "@/lib/supabase/errors";
import { qk } from "@/lib/supabase/keys";
import { apiOk } from "@/lib/supabase/shapes";
import { apiAdmin } from "@/shared/api/http";
import type { Database } from "@/types/public.types";

type Usuario = Database["public"]["Tables"]["Usuario"]["Row"];
type Sede = Database["public"]["Tables"]["Sede"]["Row"];

export type UsuarioConSede = Usuario & { sede: Sede | null };

/** Lista explícita: `*` fallaría si se revoca el privilegio de `id_auth`. */
const USUARIO_COLUMNS =
  "id,email,nombres,apellidos,usuarioDni,telefono,foto,rol,sedeId,isDeleted";

const sanitize = (value: string) => value.replace(/[,()*%]/g, " ").trim();

/**
 * Lecturas de administración. Las escrituras (alta, baja, cambio de correo/password)
 * necesitan `auth.admin` y siguen en el servidor.
 */
export function useUsuarios(params: {
  page: number;
  pageSize: number;
  search?: string;
  enabled?: boolean;
}) {
  return useQuery({
    queryKey: qk.usuarios.page(params),
    queryFn: async () => {
      const from = (params.page - 1) * params.pageSize;

      let query = getSupabase()
        .from("Usuario")
        .select(`${USUARIO_COLUMNS},Sede(*)`, { count: "exact" })
        .order("nombres", { ascending: true })
        .range(from, from + params.pageSize - 1);

      if (params.search?.trim()) {
        const term = `%${sanitize(params.search)}%`;
        query = query.or(
          `nombres.ilike.${term},apellidos.ilike.${term},usuarioDni.ilike.${term}`
        );
      }

      const { data, error, count } = await query;
      if (error) throw toAppError(error);

      return {
        status: "success" as const,
        response: (data as (Usuario & { Sede: Sede | null })[]).map(
          ({ Sede, ...usuario }) => ({ ...usuario, sede: Sede })
        ),
        total: count ?? 0,
      };
    },
    enabled: params.enabled ?? true,
  });
}

export function useUsuario(id: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: qk.usuarios.detail(id),
    queryFn: async () => {
      const { data, error } = await getSupabase()
        .from("Usuario")
        .select(`${USUARIO_COLUMNS},Sede(*)`)
        .eq("id", id)
        .maybeSingle();

      if (error) throw toAppError(error);
      if (!data) return apiOk(null);

      const { Sede, ...usuario } = data as Usuario & { Sede: Sede | null };
      return apiOk({ ...usuario, sede: Sede });
    },
    enabled: (options?.enabled ?? true) && Boolean(id),
  });
}

/** Lo que devuelven las escrituras de administración. */
export type UsuarioMutationResult = { status: string; message: string };

/**
 * Escrituras de administración: necesitan `auth.admin` (service role), así que van a la
 * Edge Function `admin` y no a PostgREST. Reemplazan `usuarios.*` de tRPC.
 */
export function useCreateUsuario() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: Record<string, unknown>) =>
      apiAdmin<UsuarioMutationResult>("usuario.create", input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: qk.usuarios.all }),
  });
}

export function useUpdateUsuario() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: Record<string, unknown>) =>
      apiAdmin<UsuarioMutationResult>("usuario.update", input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: qk.usuarios.all }),
  });
}

export function useDisableUsuario() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { id: string }) =>
      apiAdmin<UsuarioMutationResult>("usuario.disable", input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: qk.usuarios.all }),
  });
}

export function useDeleteUsuario() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { id: string }) =>
      apiAdmin<UsuarioMutationResult>("usuario.delete", input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: qk.usuarios.all }),
  });
}
