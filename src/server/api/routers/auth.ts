import { env } from "@/env.mjs";
import { signUpSchema } from "@/schemas";
import { createTRPCRouter, publicProcedure } from "@/server/api/trpc";
import { createSupabaseAdminClient } from "@/server/supabase/admin-client";
import { TRPCError } from "@trpc/server";
import { nanoid } from "nanoid";

/**
 * Autoregistro por invitación. Las credenciales viven solo en Supabase Auth; la fila
 * `Usuario` guarda el perfil y el vínculo `id_auth`.
 */
export const authRouter = createTRPCRouter({
  signUp: publicProcedure
    .input(signUpSchema)
    .mutation(async ({ input }) => {
      // Invite-only: si no hay código configurado, el registro queda cerrado.
      const inviteCode = env.SIGNUP_INVITE_CODE;
      if (!inviteCode || input.inviteCode !== inviteCode) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Código de invitación inválido",
        });
      }

      const admin = createSupabaseAdminClient();

      const { data: existing } = await admin
        .from("Usuario")
        .select("email,usuarioDni")
        .or(`email.eq.${input.email},usuarioDni.eq.${input.usuarioDni}`)
        .maybeSingle();

      if (existing?.email === input.email) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "El correo ya está registrado",
        });
      }
      if (existing?.usuarioDni === input.usuarioDni) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "El DNI ya está registrado",
        });
      }

      const { data: sede } = await admin
        .from("Sede")
        .select("id")
        .eq("id", input.sedeId)
        .maybeSingle();

      if (!sede) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "La sede seleccionada no existe",
        });
      }

      const { data: created, error } = await admin.auth.admin.createUser({
        email: input.email,
        password: input.password,
        email_confirm: true,
      });

      if (error || !created.user) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: error?.message ?? "No se pudo crear la cuenta",
        });
      }

      const { error: insertError } = await admin.from("Usuario").insert({
        id: nanoid(),
        email: input.email,
        nombres: input.nombres,
        apellidos: input.apellidos,
        usuarioDni: input.usuarioDni,
        telefono: input.telefono,
        sedeId: input.sedeId,
        id_auth: created.user.id,
        rol: "USER",
      });

      if (insertError) {
        await admin.auth.admin.deleteUser(created.user.id);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Error al crear el usuario",
        });
      }

      return { status: "success", message: "Cuenta creada" };
    }),
});
