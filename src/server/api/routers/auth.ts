import { env } from "@/env.mjs";
import { signUpSchema } from "@/schemas";
import { createTRPCRouter, publicProcedure } from "@/server/api/trpc";
import { createSupabaseAdminClient } from "@/server/supabase/admin-client";
import { usernameToAuthEmail } from "@/shared/auth/auth-email";
import { TRPCError } from "@trpc/server";
import { hashSync } from "bcrypt";

/** Prisma requires a password column; auth is enforced by Supabase only. */
const PLACEHOLDER_PASSWORD_HASH = hashSync("supabase-auth-only", 10);

export const authRouter = createTRPCRouter({
  session: publicProcedure.query(({ ctx }) => ctx.session),

  /**
   * Public self-registration. Mirrors `usuarios.createUser` but always creates
   * a regular USER and does not accept a role or arbitrary defaults.
   */
  signUp: publicProcedure
    .input(signUpSchema)
    .mutation(async ({ input, ctx }) => {
      // Invite-only: if no code is configured, registration stays closed.
      const inviteCode = env.SIGNUP_INVITE_CODE;
      if (!inviteCode || input.inviteCode !== inviteCode) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Código de invitación inválido",
        });
      }

      const existing = await ctx.prisma.usuario.findFirst({
        where: {
          OR: [{ username: input.username }, { usuarioDni: input.usuarioDni }],
        },
        select: { username: true, usuarioDni: true },
      });

      if (existing?.username === input.username) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "El nombre de usuario ya existe",
        });
      }

      if (existing?.usuarioDni === input.usuarioDni) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "El DNI ya está registrado",
        });
      }

      const sede = await ctx.prisma.sede.findUnique({
        where: { id: input.sedeId },
        select: { id: true },
      });
      if (!sede) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "La sede seleccionada no existe",
        });
      }

      const admin = createSupabaseAdminClient();
      const { data: created, error } = await admin.auth.admin.createUser({
        email: usernameToAuthEmail(input.username),
        password: input.password,
        email_confirm: true,
      });

      if (error || !created.user) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: error?.message ?? "No se pudo crear la cuenta",
        });
      }

      try {
        await ctx.prisma.usuario.create({
          data: {
            username: input.username,
            nombres: input.nombres,
            apellidos: input.apellidos,
            usuarioDni: input.usuarioDni,
            telefono: input.telefono,
            sedeId: input.sedeId,
            password: PLACEHOLDER_PASSWORD_HASH,
            supabaseUserId: created.user.id,
            rol: "USER",
          },
        });
      } catch {
        await admin.auth.admin.deleteUser(created.user.id);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Error al crear el usuario",
        });
      }

      return {
        status: "success",
        message: "Cuenta creada",
      };
    }),
});
