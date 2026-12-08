import { cambiarPasswordSchema, perfilSchema } from "@/schemas";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { createSupabaseAdminClient } from "@/server/supabase/admin-client";
import { TRPCError } from "@trpc/server";

/**
 * Solo el cambio de contraseña: requiere `auth.admin`. Las lecturas y la edición del
 * perfil propio van directo por PostgREST en `src/shared/api/perfil`.
 */
export const perfilRouter = createTRPCRouter({
  updateMiPerfil: protectedProcedure
    .input(perfilSchema)
    .mutation(async ({ input, ctx }) => {
      const admin = createSupabaseAdminClient();
      const { error } = await admin
        .from("Usuario")
        .update({
          nombres: input.nombres,
          apellidos: input.apellidos,
          telefono: input.telefono,
          ...(input.foto ? { foto: input.foto } : {}),
        })
        .eq("id", ctx.session.user.id);

      if (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Error al actualizar el perfil",
        });
      }

      return { status: "success", message: "Perfil actualizado exitosamente" };
    }),

  cambiarPassword: protectedProcedure
    .input(cambiarPasswordSchema)
    .mutation(async ({ input, ctx }) => {
      const admin = createSupabaseAdminClient();

      const { data: usuario } = await admin
        .from("Usuario")
        .select("id,id_auth")
        .eq("id", ctx.session.user.id)
        .maybeSingle();

      if (!usuario) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "El usuario no existe",
        });
      }

      const authId = usuario.id_auth as string | null;
      if (!authId) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "La cuenta no está vinculada a Supabase",
        });
      }

      if (input.currentPassword === input.newPassword) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "La nueva contraseña debe ser diferente a la actual",
        });
      }

      const { data: authUser, error: authUserError } =
        await admin.auth.admin.getUserById(authId);
      const email = authUser.user?.email;

      if (authUserError || !email) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "La cuenta no tiene un correo asociado en Supabase",
        });
      }

      const { error: verifyError } = await admin.auth.signInWithPassword({
        email,
        password: input.currentPassword,
      });

      if (verifyError) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "La contraseña actual no es correcta",
        });
      }

      const { error } = await admin.auth.admin.updateUserById(authId, {
        password: input.newPassword,
      });

      if (error) {
        throw new TRPCError({ code: "BAD_REQUEST", message: error.message });
      }

      return {
        status: "success",
        message: "Contraseña actualizada exitosamente",
      };
    }),
});
