/**
 * Operaciones que necesitan `auth.admin` (service role).
 *
 * No pueden vivir en el navegador: crear, banear o borrar usuarios de Supabase Auth, y
 * cambiar el correo o la contraseña de *otra* persona sólo existen en la Admin API.
 *
 * Deploy: `supabase functions deploy admin`
 * (`SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` los inyecta la plataforma.)
 *
 * Ya no hay `SIGNUP_INVITE_CODE`: el registro es abierto y crea una empresa nueva.
 * Los ids los genera la base (`bigint generated always as identity`): aquí no se
 * fabrica ningún identificador.
 *
 * Entrada: `POST` con `{ action, payload }` y el JWT del usuario en `Authorization`.
 */
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

type AppErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "VALIDATION"
  | "UNKNOWN";

const STATUS: Record<AppErrorCode, number> = {
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  VALIDATION: 422,
  UNKNOWN: 500,
};

class ApiError extends Error {
  constructor(readonly code: AppErrorCode, message: string) {
    super(message);
  }
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

const admin: SupabaseClient = createClient(SUPABASE_URL, SERVICE_ROLE, {
  auth: { autoRefreshToken: false, persistSession: false },
});

type Perfil = {
  id: number;
  rol: string;
  id_auth: string | null;
  tenant_id: number;
};

/** Id de Supabase Auth (`usuarios.id_auth`) del que llama, verificado contra el JWT. */
async function caller(header: string | null): Promise<Perfil> {
  const token = header?.replace(/^Bearer\s+/i, "");
  if (!token) throw new ApiError("UNAUTHORIZED", "Falta el token de sesión");

  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) {
    throw new ApiError(
      "UNAUTHORIZED",
      "Tu sesión expiró. Vuelve a iniciar sesión."
    );
  }

  const { data: perfil, error: perfilError } = await admin
    .from("usuarios")
    .select("id,rol,id_auth,tenant_id")
    .eq("id_auth", data.user.id)
    .maybeSingle();

  if (perfilError) throw new ApiError("UNKNOWN", perfilError.message);
  if (!perfil) throw new ApiError("FORBIDDEN", "El usuario no existe");

  return perfil as Perfil;
}

async function requireAdmin(header: string | null) {
  const perfil = await caller(header);
  if (perfil.rol !== "ADMIN" && perfil.rol !== "OWNER") {
    throw new ApiError(
      "FORBIDDEN",
      "No tienes permisos para realizar esta acción"
    );
  }
  return perfil;
}

type Payload = Record<string, unknown>;

const str = (payload: Payload, key: string) => {
  const value = payload[key];
  if (typeof value !== "string" || !value) {
    throw new ApiError("VALIDATION", `Falta el campo ${key}`);
  }
  return value;
};

/** Id numérico (bigint identity). Acepta número o string numérico (formularios). */
const num = (payload: Payload, key: string): number => {
  const value = payload[key];
  const id = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError("VALIDATION", `Falta el campo ${key}`);
  }
  return id;
};

const SERIES_BOLETO = ["B001", "B002", "B003", "B004"];
const SERIES_FACTURA = ["F001", "F002", "F003", "F004"];
const SLUG = /^[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$/;

// ---------------------------------------------------------------- actions

/**
 * Autoregistro de una empresa nueva.
 *
 * Ya no hay código de invitación: cualquiera crea su empresa y queda como `OWNER`. Lo que
 * cierra el registro ahora es el aislamiento, no un secreto compartido.
 *
 * Se crea el usuario de Auth y luego el RPC `crear_empresa_con_admin` crea empresa, sede
 * y perfil en una sola transacción. Si el RPC falla, se borra el usuario de Auth.
 */
async function signUp(payload: Payload) {
  const empresaNombre = str(payload, "empresaNombre");
  const empresaSlug = str(payload, "empresaSlug").toLowerCase().trim();
  const sedeAgencia = str(payload, "sedeAgencia");
  const sedeUbicacion = str(payload, "sedeUbicacion");
  const serieBoleto = str(payload, "serieBoleto");
  const serieFactura = str(payload, "serieFactura");
  const email = str(payload, "email").trim().toLowerCase();
  const password = str(payload, "password");
  const usuarioDni = str(payload, "usuarioDni");
  // Se leen antes de crear nada: si faltara un campo, el error no debe dejar una empresa
  // ni un usuario de Auth a medio crear.
  const nombres = str(payload, "nombres");
  const apellidos = str(payload, "apellidos");
  const telefono = str(payload, "telefono");

  if (!SLUG.test(empresaSlug)) {
    throw new ApiError(
      "VALIDATION",
      "El identificador solo admite minúsculas, números y guiones (3 a 32)"
    );
  }
  if (!SERIES_BOLETO.includes(serieBoleto)) {
    throw new ApiError("VALIDATION", "Serie de boleto inválida");
  }
  if (!SERIES_FACTURA.includes(serieFactura)) {
    throw new ApiError("VALIDATION", "Serie de factura inválida");
  }

  const { data: slugOwner } = await admin
    .from("empresas")
    .select("id")
    .eq("slug", empresaSlug)
    .maybeSingle();

  if (slugOwner) {
    throw new ApiError("CONFLICT", "Ese identificador ya está en uso");
  }

  // El email es la credencial de Supabase Auth: único global, no por empresa.
  const { data: emailOwner } = await admin
    .from("usuarios")
    .select("id")
    .eq("email", email)
    .maybeSingle();

  if (emailOwner) {
    throw new ApiError("CONFLICT", "El correo ya está registrado");
  }

  const { data: created, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (error || !created.user) {
    throw new ApiError(
      "VALIDATION",
      error?.message ?? "No se pudo crear el usuario"
    );
  }

  const { data: filas, error: rpcError } = await admin.rpc(
    "crear_empresa_con_admin",
    {
      p_nombre: empresaNombre,
      p_slug: empresaSlug,
      p_estado: "ACTIVO",
      p_id_auth: created.user.id,
      p_sede_agencia: sedeAgencia,
      p_sede_ubicacion: sedeUbicacion,
      p_serie_boleto: serieBoleto,
      p_serie_factura: serieFactura,
      p_usuario_email: email,
      p_usuario_nombres: nombres,
      p_usuario_apellidos: apellidos,
      p_usuario_dni: usuarioDni,
      p_usuario_telefono: telefono,
      p_rol: "OWNER",
    }
  );

  if (rpcError || !filas?.length) {
    await admin.auth.admin.deleteUser(created.user.id);
    throw new ApiError(
      rpcError?.code === "23505" ? "CONFLICT" : "UNKNOWN",
      rpcError?.code === "23505"
        ? "Ese identificador ya está en uso"
        : (rpcError?.message ?? "No se pudo crear la empresa")
    );
  }

  return {
    status: "success",
    message: "Empresa creada",
    tenantId: filas[0].empresa_id,
  };
}

async function createUser(payload: Payload, tenantId: number) {
  const email = str(payload, "email");
  const password = str(payload, "password");
  const usuarioDni = str(payload, "usuarioDni");

  // El DNI es único por empresa (§2 de ARCHITECTURE-V2): dos empresas pueden tener el
  // mismo documento, la misma empresa no.
  const { data: existing } = await admin
    .from("usuarios")
    .select("id,usuario_dni")
    .eq("tenant_id", tenantId)
    .eq("usuario_dni", usuarioDni)
    .maybeSingle();

  if (existing) {
    throw new ApiError("CONFLICT", "El DNI ya está registrado");
  }

  const { data: emailOwner } = await admin
    .from("usuarios")
    .select("id")
    .eq("email", email)
    .maybeSingle();

  if (emailOwner) {
    throw new ApiError("CONFLICT", "El correo ya está registrado");
  }

  const { data: created, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (error || !created.user) {
    throw new ApiError(
      "VALIDATION",
      error?.message ?? "No se pudo crear el usuario en auth"
    );
  }

  const { password: _password, ...perfil } = payload;

  const { error: insertError } = await admin.from("usuarios").insert({
    ...perfil,
    tenant_id: tenantId,
    id_auth: created.user.id,
  });

  if (insertError) {
    await admin.auth.admin.deleteUser(created.user.id);
    throw new ApiError("UNKNOWN", insertError.message);
  }

  return { status: "success", message: "Usuario Creado" };
}

async function updateUser(payload: Payload, actorId: number) {
  const id = num(payload, "id");
  const email = str(payload, "email");

  const { data: existing, error } = await admin
    .from("usuarios")
    .select("id,email,id_auth,rol")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new ApiError("UNKNOWN", error.message);
  if (!existing) throw new ApiError("NOT_FOUND", "El usuario no existe");

  if (existing.rol === "ADMIN" && existing.id !== actorId) {
    throw new ApiError(
      "VALIDATION",
      "No es posible modificar a otro administrador"
    );
  }

  const authId = existing.id_auth as string | null;

  if (existing.email !== email) {
    const { data: owner } = await admin
      .from("usuarios")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (owner && owner.id !== id) {
      throw new ApiError("CONFLICT", "El correo ya está registrado");
    }

    if (authId) {
      const { error: authError } = await admin.auth.admin.updateUserById(
        authId,
        {
          email,
          email_confirm: true,
        }
      );
      if (authError) throw new ApiError("VALIDATION", authError.message);
    }
  }

  if (typeof payload.password === "string" && payload.password && authId) {
    const { error: authError } = await admin.auth.admin.updateUserById(authId, {
      password: payload.password,
    });
    if (authError) throw new ApiError("VALIDATION", authError.message);
  }

  const { id: _id, password: _password, ...perfil } = payload;

  const { error: updateError } = await admin
    .from("usuarios")
    .update(perfil)
    .eq("id", id);

  if (updateError) throw new ApiError("UNKNOWN", updateError.message);

  return { status: "success", message: "Usuario actualizado exitosamente" };
}

async function target(id: number) {
  const { data: user } = await admin
    .from("usuarios")
    .select("id,rol,id_auth")
    .eq("id", id)
    .maybeSingle();

  if (!user) throw new ApiError("NOT_FOUND", "El usuario no existe");
  return user as { id: number; rol: string; id_auth: string | null };
}

async function disableUser(payload: Payload, actorId: number) {
  const user = await target(num(payload, "id"));

  if (user.rol === "ADMIN") {
    throw new ApiError(
      "VALIDATION",
      "No es posible deshabilitar a un usuario administrador"
    );
  }
  if (user.id === actorId) {
    throw new ApiError(
      "VALIDATION",
      "Error, no se puede deshabilitar a si mismo"
    );
  }

  if (user.id_auth) {
    const { error } = await admin.auth.admin.updateUserById(user.id_auth, {
      // ~100 años: no hay "unban" en el flujo actual.
      ban_duration: "876000h",
    });
    if (error) throw new ApiError("UNKNOWN", error.message);
  }

  await admin.from("usuarios").update({ is_deleted: true }).eq("id", user.id);
  return { status: "success", message: "Usuario deshabilitado" };
}

async function deleteUser(payload: Payload, actorId: number) {
  const user = await target(num(payload, "id"));

  if (user.rol === "ADMIN") {
    throw new ApiError("VALIDATION", "No es posible borrar a un administrador");
  }
  if (user.id === actorId) {
    throw new ApiError(
      "VALIDATION",
      "No es posible borrar el usuario con el que se ha iniciado sesión"
    );
  }

  const { count } = await admin
    .from("boletos")
    .select("id", { count: "exact", head: true })
    .eq("usuario_id", user.id);

  if ((count ?? 0) > 0) {
    throw new ApiError(
      "VALIDATION",
      "No es posible borrar este usuario, tiene actividad registrada en el sistema"
    );
  }

  if (user.id_auth) {
    // `usuarios_id_auth_fkey` es ON DELETE CASCADE: borrar el usuario de auth borra su fila.
    const { error } = await admin.auth.admin.deleteUser(user.id_auth);
    if (error) throw new ApiError("UNKNOWN", error.message);
  } else {
    await admin.from("usuarios").delete().eq("id", user.id);
  }

  return { status: "success", message: "Usuario eliminado exitosamente" };
}

async function cambiarPassword(payload: Payload, header: string | null) {
  const perfil = await caller(header);
  const currentPassword = str(payload, "currentPassword");
  const newPassword = str(payload, "newPassword");

  if (!perfil.id_auth) {
    throw new ApiError("VALIDATION", "La cuenta no está vinculada a Supabase");
  }
  if (currentPassword === newPassword) {
    throw new ApiError(
      "VALIDATION",
      "La nueva contraseña debe ser diferente a la actual"
    );
  }

  const { data: authUser, error: authUserError } =
    await admin.auth.admin.getUserById(perfil.id_auth);
  const email = authUser.user?.email;

  if (authUserError || !email) {
    throw new ApiError(
      "VALIDATION",
      "La cuenta no tiene un correo asociado en Supabase"
    );
  }

  // Igual que el procedure: se comprueba la contraseña actual iniciando sesión.
  const { error: verifyError } = await admin.auth.signInWithPassword({
    email,
    password: currentPassword,
  });
  if (verifyError) {
    throw new ApiError("VALIDATION", "La contraseña actual no es correcta");
  }

  const { error } = await admin.auth.admin.updateUserById(perfil.id_auth, {
    password: newPassword,
  });
  if (error) throw new ApiError("VALIDATION", error.message);

  return {
    status: "success",
    message: "Contraseña actualizada exitosamente",
  };
}

// ---------------------------------------------------------------- handler

Deno.serve(async (request) => {
  if (request.method !== "POST") {
    return json({ code: "NOT_FOUND", message: "Método no permitido" }, 405);
  }

  if (!SUPABASE_URL || !SERVICE_ROLE) {
    return json(
      { code: "UNKNOWN", message: "Falta configuración del servidor" },
      500
    );
  }

  const authHeader = request.headers.get("Authorization");
  const body = (await request.json().catch(() => null)) as {
    action?: string;
    payload?: Payload;
  } | null;

  const action = body?.action;
  const payload = body?.payload ?? {};

  if (!action) {
    return json({ code: "VALIDATION", message: "Falta la acción" }, 422);
  }

  try {
    let result: unknown;

    switch (action) {
      case "signup":
        result = await signUp(payload);
        break;
      case "password.change":
        result = await cambiarPassword(payload, authHeader);
        break;
      case "usuario.create": {
        const actor = await requireAdmin(authHeader);
        result = await createUser(payload, actor.tenant_id);
        break;
      }
      case "usuario.update": {
        const actor = await requireAdmin(authHeader);
        result = await updateUser(payload, actor.id);
        break;
      }
      case "usuario.disable": {
        const actor = await requireAdmin(authHeader);
        result = await disableUser(payload, actor.id);
        break;
      }
      case "usuario.delete": {
        const actor = await requireAdmin(authHeader);
        result = await deleteUser(payload, actor.id);
        break;
      }
      default:
        return json(
          { code: "NOT_FOUND", message: "Acción no encontrada" },
          404
        );
    }

    return json({ status: "success", response: result });
  } catch (error) {
    if (error instanceof ApiError) {
      return json(
        { code: error.code, message: error.message },
        STATUS[error.code]
      );
    }
    return json(
      { code: "UNKNOWN", message: "Ocurrió un error inesperado." },
      500
    );
  }
});
