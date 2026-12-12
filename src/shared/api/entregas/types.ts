/**
 * Entrega del boleto al pasajero.
 *
 * La fila la escribe el servidor (`entregas` sólo tiene grant de lectura), así
 * que llega en snake_case tal como está en la tabla y `services.ts` la convierte
 * en la etiqueta que muestra la UI.
 */
export type CanalEntrega = "EMAIL" | "WHATSAPP";

export type EntregaEstado =
  | "PENDIENTE"
  | "ENVIADO"
  | "ENTREGADO"
  | "FALLIDO"
  | "REBOTADO"
  | "DESCONOCIDO";

export type EntregaRow = {
  id: number;
  boleto_id: number;
  canal: string;
  destinatario: string;
  estado: string;
  proveedor: string;
  proveedor_mensaje_id: string | null;
  idempotency_key: string;
  intentos: number;
  error_codigo: string | null;
  ultimo_error: string | null;
  enviado_at: string | null;
  entregado_at: string | null;
  created_at: string;
  updated_at: string;
  /** `false` cuando ya había salido y no se pidió reenviar. */
  reenviado: boolean;
};

export type EnviarBoletoInput = {
  boletoId: number;
  /** Correo que se pide cuando el boleto no tiene: el servidor lo guarda en él. */
  email?: string;
  /** "Reenviar" explícito: sube la clave de idempotencia a `n + 1`. */
  reenviar?: boolean;
};

export type EnviarWhatsappInput = {
  boletoId: number;
  /** Celular de 9 dígitos cuando el boleto no tiene: el servidor lo guarda. */
  telefono?: string;
  /** "Reenviar" explícito: sube la clave de idempotencia a `n + 1`. */
  reenviar?: boolean;
};
