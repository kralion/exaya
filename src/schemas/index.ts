import { z } from "zod";

// Boleto Schema
export const boletoSchema = z.object({
  id: z.string().optional(),
  usuarioId: z.string(),
  destino: z.string(),
  metodoPago: z.string(),
  asiento: z.number().nonnegative().min(1),
  estado: z.enum(["DISPONIBLE", "PAGADO", "RESERVADO"]),
  pasajeroDni: z.string().min(8).max(8),
  codigo: z.string(),
  pasajeroNombres: z.string().default("No Registrado"),
  pasajeroApellidos: z.string(),
  viajeId: z.string(),
  precio: z.number().nonnegative().min(1),
});

// Bus Schema
export const busSchema = z.object({
  modelo: z.string(),
  foto: z.string().optional(),
  placa: z.string(),
  asientos: z.number(),
});

// Conductor Schema
export const conductorSchema = z.object({
  foto: z.string().optional(),
  conductorDni: z.string().min(8).max(8),
  numeroLicencia: z.string(),
  nombres: z.string(),
  apellidos: z.string(),
  viajeId: z.string().optional(),
  claseLicencia: z.string(),
  telefono: z.string().min(9).max(9),
  disponibilidad: z.boolean(),
});

// Encomienda Schema
export const encomiendaSchema = z.object({
  remitenteDni: z.string(),
  usuarioId: z.string(),
  serie: z.enum(["B001", "F001"]),
  destino: z.string(),
  destinatarioDni: z.string(),
  codigoRastreo: z.string(),
  destinatarioNombres: z.string(),
  destinatarioApellidos: z.string(),
  remitenteNombres: z.string(),
  remitenteApellidos: z.string(),
  precio: z.number().nonnegative().min(1),
  viajeId: z.string(),
  razonSocial: z.string().optional(),
  ruc: z.string().optional(),
  fechaEnvio: z.date(),
  factura: z.boolean(),
  pagado: z.boolean(),
  descripcion: z.string(),
});

// Ruta Schema
export const rutaSchema = z.object({
  id: z.string(),
  ciudadOrigen: z.string(),
  ciudadDestino: z.string(),
  terminalDestino: z.string(),
  terminalOrigen: z.string(),
  duracionEstimada: z.number().nonnegative().min(1),
  createdAt: z.date(),
});

// Usuario Schema
// Auth (email + password) lives in Supabase; `password` is only an input for the
// Supabase admin API and is never persisted in Prisma.
export const usuarioSchema = z.object({
  email: z.string().trim().email("Correo inválido"),
  isDeleted: z.boolean().optional(),
  nombres: z.string(),
  sedeId: z.string(),
  apellidos: z.string(),
  // Optional on edition: the admin form sends an empty string when the password
  // is left untouched, which must not fail the 8-char rule.
  password: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z
      .string()
      .min(8, "Mínimo 8 caracteres")
      .max(72, "Máximo 72 caracteres")
      .optional()
  ),
  usuarioDni: z.string().min(8).max(8),
  rol: z.enum(["USER", "ADMIN", "GUEST"]),
  foto: z.string().optional(),
  telefono: z.string().min(9).max(9),
});

/** Creation always needs a password, edition does not. */
export const createUsuarioSchema = usuarioSchema.extend({
  password: z
    .string()
    .min(8, "Mínimo 8 caracteres")
    .max(72, "Máximo 72 caracteres"),
});

// Sign up Schema (invite-only self-registration)
export const signUpSchema = z.object({
  // Datos de la empresa (tenant). El slug es la identidad pública: en minúsculas, sin
  // acentos y sin espacios. La misma regla que el CHECK de la tabla.
  empresaNombre: z.string().trim().min(1, "Ingresa el nombre de tu empresa"),
  empresaSlug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$/,
      "Solo minúsculas, números y guiones (3 a 32)"
    ),
  // Primera sede de la empresa. Sus series son obligatorias y no cambian después.
  sedeAgencia: z.string().trim().min(1, "Ingresa el nombre de la sede"),
  sedeUbicacion: z.string().trim().min(1, "Ingresa la ubicación de la sede"),
  serieBoleto: z.enum(["B001", "B002", "B003", "B004"]),
  serieFactura: z.enum(["F001", "F002", "F003", "F004"]),
  email: z.string().trim().email("Correo inválido").max(255),
  password: z
    .string()
    .min(8, "Mínimo 8 caracteres")
    .max(72, "Máximo 72 caracteres"),
  nombres: z.string().trim().min(1, "Ingresa tus nombres"),
  apellidos: z.string().trim().min(1, "Ingresa tus apellidos"),
  usuarioDni: z.string().regex(/^\d{8}$/, "El DNI debe tener 8 dígitos"),
  telefono: z.string().regex(/^\d{9}$/, "El teléfono debe tener 9 dígitos"),
});

// Perfil Schema (self-service profile update)
export const perfilSchema = z.object({
  nombres: z.string().trim().min(1, "Ingresa tus nombres"),
  apellidos: z.string().trim().min(1, "Ingresa tus apellidos"),
  telefono: z.string().regex(/^\d{9}$/, "El teléfono debe tener 9 dígitos"),
  foto: z.string().optional(),
});

// Cambio de contraseña Schema
export const cambiarPasswordSchema = z.object({
  currentPassword: z.string().min(1, "Ingresa tu contraseña actual"),
  newPassword: z
    .string()
    .min(8, "Mínimo 8 caracteres")
    .max(72, "Máximo 72 caracteres"),
});

// Viaje Schema
export const viajeSchema = z.object({
  estado: z.enum(["DISPONIBLE", "CANCELADO", "LLENO"]),
  usuarioId: z.string(),
  busId: z.string(),
  rutaId: z.string(),
  conductores: z.array(z.string()),
  salida: z.date(),
  tarifaGeneral: z.number().int().nonnegative(),
  tarifas: z.array(z.number().int().nonnegative()),
});

// Paginación y búsqueda server-side para las tablas
export const paginationSchema = z.object({
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(10),
  search: z.string().optional(),
});

// Types derivados de los schemas
export type Boleto = z.infer<typeof boletoSchema>;
export type Bus = z.infer<typeof busSchema>;
export type Conductor = z.infer<typeof conductorSchema>;
export type Encomienda = z.infer<typeof encomiendaSchema>;
export type Ruta = z.infer<typeof rutaSchema>;
export type Usuario = z.infer<typeof usuarioSchema>;
export type CreateUsuario = z.infer<typeof createUsuarioSchema>;
export type Viaje = z.infer<typeof viajeSchema>;
