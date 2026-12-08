/**
 * Errors of the data layer.
 *
 * `PostgrestError` is not an exception: it comes back in the `error` field of every
 * call. `db.ts` throws it through `toAppError()` so React Query handles it like any
 * other failure and the UI can branch on `code` instead of on a message string.
 *
 * This is the replacement for `TRPCError`: same idea, one class, stable codes.
 */
export type AppErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "VALIDATION"
  | "UNKNOWN";

export class AppError extends Error {
  readonly code: AppErrorCode;

  constructor(
    code: AppErrorCode,
    message: string,
    options?: { cause?: unknown }
  ) {
    super(message, options);
    this.name = "AppError";
    this.code = code;
  }
}

/** Postgres SQLSTATE / PostgREST codes → app codes. */
const CODE_MAP: Record<string, AppErrorCode> = {
  // Postgres
  "23505": "CONFLICT", // unique_violation
  "23503": "VALIDATION", // foreign_key_violation
  "23502": "VALIDATION", // not_null_violation
  "23514": "VALIDATION", // check_violation
  "42501": "FORBIDDEN", // insufficient_privilege (RLS / grant)
  "P0002": "NOT_FOUND", // no_data_found (nuestras RPC)
  "22023": "VALIDATION", // invalid_parameter_value (nuestras RPC)
  // PostgREST
  PGRST116: "NOT_FOUND", // .single() con 0 filas
  PGRST301: "UNAUTHORIZED", // JWT expirado
  PGRST302: "UNAUTHORIZED", // sin JWT donde hace falta
};

/** Mensajes que la UI puede mostrar tal cual. */
const MESSAGES: Record<AppErrorCode, string> = {
  UNAUTHORIZED: "Tu sesión expiró. Vuelve a iniciar sesión.",
  FORBIDDEN: "No tienes permiso para realizar esta acción.",
  NOT_FOUND: "El registro no existe o fue eliminado.",
  CONFLICT: "Ya existe un registro con esos datos.",
  VALIDATION: "Los datos enviados no son válidos.",
  UNKNOWN: "Ocurrió un error inesperado.",
};

type SupabaseError = {
  code?: string | null;
  message: string;
  details?: string | null;
};

/** Casos concretos con un mensaje mejor que el genérico. */
const byDetails = (error: SupabaseError): string | null => {
  if (error.details?.includes("Boleto_viajeId_asiento_key")) {
    return "Ese asiento ya está ocupado en este viaje.";
  }
  if (error.details?.includes("Boleto_codigo_key")) {
    return "Ese código de boleto ya existe.";
  }
  if (error.details?.includes("Usuario_email_key")) {
    return "Ese correo ya está registrado.";
  }
  if (error.details?.includes("Usuario_usuarioDni_key")) {
    return "Ese DNI ya está registrado.";
  }
  if (error.details?.includes("Bus_placa_key")) {
    return "Ese número de placa ya existe.";
  }
  return null;
};

export function toAppError(error: SupabaseError): AppError {
  const code: AppErrorCode = error.code
    ? (CODE_MAP[error.code] ?? "UNKNOWN")
    : "UNKNOWN";

  return new AppError(
    code,
    byDetails(error) ?? MESSAGES[code],
    { cause: error }
  );
}

/** Para `catch` en la UI: nunca deja escapar un error sin `code`. */
export function asAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (error && typeof error === "object" && "message" in error) {
    return toAppError(error as SupabaseError);
  }
  return new AppError("UNKNOWN", MESSAGES.UNKNOWN, { cause: error });
}
