import { serviceClient } from "../supabase";

/**
 * Lecturas y escrituras de facturación, con service role.
 *
 * `empresa_facturacion_secreto` no tiene grants para `authenticated`: sólo se lee
 * aquí, y el token nunca se devuelve al cliente. El número del comprobante no se
 * calcula aquí: `boletos.serie` + `boletos.numero` ya los asignó la base.
 */
export type Ajustes = {
  tenant_id: number;
  proveedor: string;
  entorno: string;
  ruc: string;
  razon_social: string;
  nombre_comercial: string | null;
  direccion: string;
  ubigeo: string;
  emitir_automaticamente: boolean;
  activo: boolean;
};

export type Credenciales = { ruta_api: string; token_api: string };

export type Boleto = {
  id: number;
  tenant_id: number;
  sede_id: number;
  serie: string;
  numero: number;
  asiento: number;
  destino: string;
  precio: number;
  estado: string;
  fecha_registro: string;
  pasajero_dni: string;
  pasajero_nombres: string;
  pasajero_apellidos: string;
  viajes: {
    salida: string;
    ruta: { ciudad_origen: string; ciudad_destino: string };
  };
};

export type Comprobante = {
  id: number;
  boleto_id: number | null;
  tipo: string;
  serie: string;
  numero: number;
  total: number;
  estado: string;
  codigo_unico: string;
  sunat_responsecode: string | null;
  sunat_description: string | null;
  enlace: string | null;
  enlace_pdf: string | null;
  enlace_xml: string | null;
  enlace_cdr: string | null;
  cadena_qr: string | null;
  codigo_hash: string | null;
  sunat_ticket: string | null;
  intentos: number;
  ultimo_error: string | null;
};

export type AjustesInput = Omit<Ajustes, "tenant_id" | "proveedor">;

const SELECT_BOLETO =
  "id,tenant_id,sede_id,serie,numero,asiento,destino,precio,estado," +
  "fecha_registro,pasajero_dni,pasajero_nombres,pasajero_apellidos," +
  "viajes(salida,ruta:rutas(ciudad_origen,ciudad_destino))";

export async function ajustesDeEmpresa(
  tenantId: number
): Promise<Ajustes | null> {
  const { data, error } = await serviceClient()
    .from("empresa_facturacion")
    .select("*")
    .eq("tenant_id", tenantId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as Ajustes | null;
}

export async function credencialesDeEmpresa(
  tenantId: number
): Promise<Credenciales | null> {
  const { data, error } = await serviceClient()
    .from("empresa_facturacion_secreto")
    .select("ruta_api,token_api")
    .eq("tenant_id", tenantId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as Credenciales | null;
}

export async function guardarAjustes(
  tenantId: number,
  ajustes: AjustesInput
): Promise<Ajustes> {
  const { data, error } = await serviceClient()
    .from("empresa_facturacion")
    .upsert({ ...ajustes, tenant_id: tenantId }, { onConflict: "tenant_id" })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as Ajustes;
}

export async function guardarCredenciales(
  tenantId: number,
  credenciales: Credenciales
): Promise<void> {
  const { error } = await serviceClient()
    .from("empresa_facturacion_secreto")
    .upsert(
      { ...credenciales, tenant_id: tenantId },
      { onConflict: "tenant_id" }
    );

  if (error) throw new Error(error.message);
}

export async function boletoDeTenant(
  boletoId: number,
  tenantId: number
): Promise<Boleto | null> {
  const { data, error } = await serviceClient()
    .from("boletos")
    .select(SELECT_BOLETO)
    .eq("id", boletoId)
    .eq("tenant_id", tenantId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as unknown as Boleto | null;
}

export async function comprobanteDeBoleto(
  boletoId: number,
  tenantId: number
): Promise<Comprobante | null> {
  const { data, error } = await serviceClient()
    .from("comprobantes")
    .select("*")
    .eq("boleto_id", boletoId)
    .eq("tenant_id", tenantId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as Comprobante | null;
}

/**
 * Inserta el comprobante o actualiza el que ya existe para ese boleto: el estado
 * de SUNAT se guarda en el mismo registro, sin historial.
 */
export async function guardarComprobante(
  previo: Comprobante | null,
  fila: Record<string, unknown>
): Promise<Comprobante> {
  const db = serviceClient();

  if (previo) {
    const { data, error } = await db
      .from("comprobantes")
      .update(fila)
      .eq("id", previo.id)
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    return data as Comprobante;
  }

  const { data, error } = await db
    .from("comprobantes")
    .insert(fila)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as Comprobante;
}
