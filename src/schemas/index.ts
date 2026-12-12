import { z } from "zod";

// Boleto Schema
// `codigo`, `serie`, `numero` y `sede_id` los asigna el trigger de la base.
// `id` lo genera la base (identity). El cliente no los envía.
export const boletoSchema = z.object({
  usuario_id: z.number().int().positive(),
  viaje_id: z.number().int().positive(),
  destino: z.string(),
  metodo_pago: z.string(),
  asiento: z.number().nonnegative().min(1),
  estado: z.enum(["DISPONIBLE", "PAGADO", "RESERVADO"]),
  pasajero_dni: z.string().min(8).max(8),
  pasajero_nombres: z.string().default("No Registrado"),
  pasajero_apellidos: z.string(),
  // Con el correo se envía el boleto al pasajero; el boleto puede no tenerlo.
  pasajero_email: z
    .string()
    .trim()
    .email("Correo inválido")
    .max(254)
    .optional()
    .or(z.literal("")),
  // El celular sólo lo usa WhatsApp: 9 dígitos, empieza con 9, y es opcional.
  pasajero_telefono: z
    .string()
    .trim()
    .regex(/^9\d{8}$/, "El celular debe tener 9 dígitos")
    .optional()
    .or(z.literal("")),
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
  conductor_dni: z.string().min(8).max(8),
  numero_licencia: z.string(),
  nombres: z.string(),
  apellidos: z.string(),
  viaje_id: z.number().int().positive().optional(),
  clase_licencia: z.string(),
  telefono: z.string().min(9).max(9),
  disponibilidad: z.boolean(),
});

// Encomienda Schema
// `codigo_rastreo`, `numero`, `serie`, `sede_id` y `id` los asigna la base (trigger / identity).
export const encomiendaSchema = z.object({
  remitente_dni: z.string(),
  usuario_id: z.number().int().positive(),
  destino: z.string(),
  destinatario_dni: z.string(),
  destinatario_nombres: z.string(),
  destinatario_apellidos: z.string(),
  remitente_nombres: z.string(),
  remitente_apellidos: z.string(),
  precio: z.number().nonnegative().min(1),
  viaje_id: z.number().int().positive().optional(),
  razon_social: z.string().optional(),
  ruc: z.string().optional(),
  fecha_envio: z.date(),
  factura: z.boolean(),
  pagado: z.boolean(),
  descripcion: z.string(),
});

// Ruta Schema
export const rutaSchema = z.object({
  id: z.number().int().positive(),
  ciudad_origen: z.string(),
  ciudad_destino: z.string(),
  terminal_destino: z.string(),
  terminal_origen: z.string(),
  duracion_estimada: z.number().nonnegative().min(1),
  created_at: z.date(),
});

// Usuario Schema
// Auth (email + password) lives in Supabase; `password` is only an input for the
// Supabase admin API and is never persisted in Prisma.
export const usuarioSchema = z.object({
  email: z.string().trim().email("Correo inválido"),
  isDeleted: z.boolean().optional(),
  nombres: z.string(),
  sedeId: z.number().int().positive(),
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
  usuarioId: z.number().int().positive(),
  busId: z.number().int().positive(),
  rutaId: z.number().int().positive(),
  conductores: z.array(z.number().int().positive()),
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
