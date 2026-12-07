import { cambiarPasswordSchema, perfilSchema } from "@/schemas";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { createSupabaseAdminClient } from "@/server/supabase/admin-client";
import { usernameToAuthEmail } from "@/shared/auth/auth-email";
import { TRPCError } from "@trpc/server";

/**
 * Self-service profile: the signed-in user updates their own data and password.
 * Admin-only user management stays in `usuariosRouter`.
 */
export const perfilRouter = createTRPCRouter({
  getMiPerfil: protectedProcedure.query(async ({ ctx }) => {
    const usuario = await ctx.prisma.usuario.findUnique({
      where: { id: ctx.session.user.id },
      include: { sede: true },
      omit: { password: true },
    });

    if (!usuario) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "El usuario no existe",
      });
    }

    return {
      status: "success",
      response: usuario,
    };
  }),

  updateMiPerfil: protectedProcedure
    .input(perfilSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        await ctx.prisma.usuario.update({
          where: { id: ctx.session.user.id },
          data: {
            nombres: input.nombres,
            apellidos: input.apellidos,
            telefono: input.telefono,
            ...(input.foto ? { foto: input.foto } : {}),
          },
        });
        return {
          status: "success",
          message: "Perfil actualizado exitosamente",
        };
      } catch {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Error al actualizar el perfil",
        });
      }
    }),

  cambiarPassword: protectedProcedure
    .input(cambiarPasswordSchema)
    .mutation(async ({ input, ctx }) => {
      const usuario = await ctx.prisma.usuario.findUnique({
        where: { id: ctx.session.user.id },
      });

      if (!usuario) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "El usuario no existe",
        });
      }

      if (!usuario.supabaseUserId) {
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

      const admin = createSupabaseAdminClient();

      // Verifies the current password against Supabase Auth (admin client does
      // not persist the resulting session).
      const { error: verifyError } = await admin.auth.signInWithPassword({
        email: usernameToAuthEmail(usuario.username),
        password: input.currentPassword,
      });

      if (verifyError) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "La contraseña actual no es correcta",
        });
      }

      const { error } = await admin.auth.admin.updateUserById(
        usuario.supabaseUserId,
        { password: input.newPassword }
      );

      if (error) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: error.message,
        });
      }

      return {
        status: "success",
        message: "Contraseña actualizada exitosamente",
      };
    }),
});
