import { apiAuth, type ApiOk } from "@/shared/api/http";

import type {
  CanalEntrega,
  EnviarBoletoInput,
  EnviarWhatsappInput,
  EntregaRow,
} from "./types";

/**
 * Entregas del boleto: todo pasa por el servidor, que es el único que ve la
 * clave del proveedor de correos. El envío es idempotente y el historial viene
 * filtrado por la empresa del usuario.
 */
export async function fetchCanalesEntrega(): Promise<CanalEntrega[]> {
  const { response } = await apiAuth<ApiOk<CanalEntrega[]>>(
    "GET",
    "/entregas/canales"
  );
  return response;
}

export async function fetchEntregasBoleto(
  boletoId: number
): Promise<EntregaRow[]> {
  const { response } = await apiAuth<ApiOk<EntregaRow[]>>(
    "GET",
    `/entregas/boletos/${boletoId}`
  );
  return response;
}

export async function postEnviarBoletoEmail({
  boletoId,
  email,
  reenviar,
}: EnviarBoletoInput): Promise<EntregaRow> {
  const { response } = await apiAuth<ApiOk<EntregaRow>>(
    "POST",
    `/entregas/boletos/${boletoId}/email`,
    {
      ...(email ? { email } : {}),
      ...(reenviar ? { reenviar: true } : {}),
    }
  );
  return response;
}

/**
 * Envío por WhatsApp: la plantilla y el PDF del boleto los arma el servidor, que
 * es el único que tiene la clave de Kapso y el número remitente.
 */
export async function postEnviarWhatsapp({
  boletoId,
  telefono,
  reenviar,
}: EnviarWhatsappInput): Promise<EntregaRow> {
  const { response } = await apiAuth<ApiOk<EntregaRow>>(
    "POST",
    `/entregas/boletos/${boletoId}/whatsapp`,
    {
      ...(telefono ? { telefono } : {}),
      ...(reenviar ? { reenviar: true } : {}),
    }
  );
  return response;
}
