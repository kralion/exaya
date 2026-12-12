import type { BoletoEntrega, Empresa, Entrega } from "./db";
import { entregaEmail } from "./email";
import { entregaWhatsapp } from "./whatsapp";

/**
 * La entrega del boleto, detrás de una interfaz por canal.
 *
 * El enrutador sólo conoce `CANALES[canal]`: el plan de WhatsApp agrega su
 * archivo y su entrada en el registro, sin tocar los endpoints ni la UI del
 * boleto (que pinta los botones que devuelve `GET /api/entregas/canales`).
 */
export type CanalEntrega = "EMAIL" | "WHATSAPP";

export type ResultadoEntrega = {
  estado: "ENVIADO" | "FALLIDO" | "DESCONOCIDO";
  proveedorMensajeId: string | null;
  errorCodigo: string | null;
  ultimoError: string | null;
};

export type EntradaEntrega = {
  boleto: BoletoEntrega;
  empresa: Empresa;
  /** Correo o teléfono, tal como se envía. */
  destinatario: string;
  idempotencyKey: string;
  /** La fila `PENDIENTE` ya insertada, para lo que el canal necesite. */
  entrega: Entrega;
};

export interface TicketDelivery {
  readonly canal: CanalEntrega;
  /** Si el servidor tiene lo que necesita (clave, remitente verificado). */
  configurado(): boolean;
  /** Un intento: arma el contenido, habla con el proveedor y devuelve el estado. */
  enviar(entrada: EntradaEntrega): Promise<ResultadoEntrega>;
}

export const CANALES: Partial<Record<CanalEntrega, TicketDelivery>> = {
  EMAIL: entregaEmail,
  WHATSAPP: entregaWhatsapp,
};

export const canalDe = (canal: string): TicketDelivery | null =>
  CANALES[canal as CanalEntrega] ?? null;

/** Canales que el servidor tiene configurados: son los botones de la UI. */
export const canalesConfigurados = (): CanalEntrega[] =>
  (Object.keys(CANALES) as CanalEntrega[]).filter((canal) =>
    CANALES[canal]?.configurado()
  );
