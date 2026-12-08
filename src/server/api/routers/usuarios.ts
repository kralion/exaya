import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { nanoid } from "nanoid";

import { adminProcedure, createTRPCRouter } from "@/server/api/trpc";
import { createSupabaseAdminClient } from "@/server/supabase/admin-client";
import { createUsuarioSchema, usuarioSchema } from "@/schemas";
import { toAppError } from "@/lib/supabase/errors";

/**
 * Escrituras de administración.
 *
 * Necesitan `auth.admin` (service role), así que no pueden vivir en el navegador. Las
 * lecturas (`getAllUsuarios`, `getUsuarioById`) ya van por PostgREST en
 * `src/shared/api/usuarios`.
 */
export const usuariosRouter = createTRPCRouter({
  createUser: adminProcedure
    .input(createUsuarioSchema)
    .mutation(async ({ input }) => {
      const admin = createSupabaseAdminClient();

      const { data: existing } = await admin
        .from("Usuario")
        .select("id,email,usuarioDni")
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

      const { data: created, error } = await admin.auth.admin.createUser({
        email: input.email,
        password: input.password,
        email_confirm: true,
      });

      if (error || !created.user) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: error?.message ?? "No se pudo crear el usuario en auth",
        });
      }

      const { password: _password, ...perfil } = input;
      const { error: insertError } = await admin.from("Usuario").insert({
        ...perfil,
        id: nanoid(),
        id_auth: created.user.id,
      });

      if (insertError) {
        await admin.auth.admin.deleteUser(created.user.id);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: toAppError(insertError).message,
        });
      }

      return { status: "success", message: "Usuario Creado" };
    }),

  updateUser: adminProcedure
    .input(usuarioSchema.extend({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const admin = createSupabaseAdminClient();

      const { data: existing, error: readError } = await admin
        .from("Usuario")
        .select("id,email,id_auth,rol")
        .eq("id", input.id)
        .maybeSingle();

      if (readError) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: toAppError(readError).message,
        });
      }
      if (!existing) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "El usuario no existe",
        });
      }

      if (existing.rol === "ADMIN" && existing.id !== ctx.session.user.id) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "No es posible modificar a otro administrador",
        });
      }

      const authId = existing.id_auth as string | null;

      if (existing.email !== input.email) {
        const { data: owner } = await admin
          .from("Usuario")
          .select("id")
          .eq("email", input.email)
          .maybeSingle();

        if (owner && owner.id !== input.id) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "El correo ya está registrado",
          });
        }

        if (authId) {
          const { error } = await admin.auth.admin.updateUserById(authId, {
            email: input.email,
            email_confirm: true,
          });
          if (error) {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: error.message,
            });
          }
        }
      }

      if (input.password && authId) {
        const { error } = await admin.auth.admin.updateUserById(authId, {
          password: input.password,
        });
        if (error) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: error.message,
          });
        }
      }

      const { id, password: _password, ...perfil } = input;
      const { error: updateError } = await admin
        .from("Usuario")
        .update(perfil)
        .eq("id", id);

      if (updateError) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: toAppError(updateError).message,
        });
      }

      return { status: "success", message: "Usuario actualizado exitosamente" };
    }),

  disableUser: adminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const admin = createSupabaseAdminClient();

      const { data: user } = await admin
        .from("Usuario")
        .select("id,rol,id_auth")
        .eq("id", input.id)
        .maybeSingle();

      if (!user) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "El usuario no existe",
        });
      }
      if (user.rol === "ADMIN") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "No es posible deshabilitar a un usuario administrador",
        });
      }
      if (ctx.session.user.id === user.id) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Error, no se puede deshabilitar a si mismo",
        });
      }

      if (user.id_auth) {
        const { error } = await admin.auth.admin.updateUserById(
          user.id_auth as string,
          { ban_duration: "876000h" }
        );
        if (error) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: error.message,
          });
        }
      }

      await admin.from("Usuario").update({ isDeleted: true }).eq("id", input.id);
      return { status: "success", message: "Usuario deshabilitado" };
    }),

  deleteUser: adminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const admin = createSupabaseAdminClient();

      const { data: user } = await admin
        .from("Usuario")
        .select("id,rol,id_auth")
        .eq("id", input.id)
        .maybeSingle();

      if (!user) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "El usuario no existe",
        });
      }
      if (user.rol === "ADMIN") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "No es posible borrar a un administrador",
        });
      }
      if (ctx.session.user.id === user.id) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message:
            "No es posible borrar el usuario con el que se ha iniciado sesión",
        });
      }

      const { count } = await admin
        .from("Boleto")
        .select("id", { count: "exact", head: true })
        .eq("usuarioId", input.id);

      if ((count ?? 0) > 0) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message:
            "No es posible borrar este usuario, tiene actividad registrada en el sistema",
        });
      }

      if (user.id_auth) {
        // La FK `Usuario_id_auth_fkey` tiene ON DELETE CASCADE: borrar el usuario de
        // `auth` elimina también su fila en `Usuario` (corrige el doble borrado viejo).
        const { error } = await admin.auth.admin.deleteUser(
          user.id_auth as string
        );
        if (error) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: error.message,
          });
        }
      } else {
        await admin.from("Usuario").delete().eq("id", input.id);
      }

      return { status: "success", message: "Usuario eliminado exitosamente" };
    }),
});
