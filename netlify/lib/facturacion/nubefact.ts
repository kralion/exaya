/**
 * Nubefact: un solo endpoint para las cuatro operaciones.
 *
 * `POST https://api.nubefact.com/api/v1/<RUTA>` con `Authorization: <TOKEN>`
 * (sin `Bearer`) y `Content-Type: application/json`; la operación va en el body.
 * La respuesta trae el CDR: no hay SOAP, ni XML ni certificado de este lado.
 *
 * Manual JSON v1: https://www.nubefact.com/integracion
 */
export type Credenciales = { ruta_api: string; token_api: string };

export type Comprobante = {
  tipo: "BOLETA" | "FACTURA";
  serie: string;
  numero: number;
  clienteTipoDoc: string;
  clienteNumDoc: string;
  clienteDenominacion: string;
  total: number;
  /** `timestamp` sin zona: la fecha de venta, hora de pared de Lima. */
  fechaDeEmision: string;
  descripcion: string;
  codigoUnico: string;
};

export type Respuesta = {
  serie?: string;
  numero?: number;
  enlace?: string;
  enlace_del_pdf?: string;
  enlace_del_xml?: string;
  enlace_del_cdr?: string;
  aceptada_por_sunat?: boolean;
  sunat_description?: string;
  sunat_responsecode?: string;
  sunat_soap_error?: string;
  sunat_ticket_numero?: string;
  cadena_para_codigo_qr?: string;
  codigo_hash?: string;
};

const TIPO: Record<Comprobante["tipo"], number> = {
  FACTURA: 1,
  BOLETA: 2,
};

/** Códigos que no hablan del documento: se reintentan. */
const REINTENTABLES = [21, 40];

export class NubefactError extends Error {
  readonly codigo: number;
  readonly reintentable: boolean;

  constructor(codigo: number, message: string) {
    super(message);
    this.name = "NubefactError";
    this.codigo = codigo;
    this.reintentable = codigo === 0 || REINTENTABLES.includes(codigo);
  }
}

/** DD-MM-AAAA: la fecha del boleto, nunca `toISOString()`. */
const fechaDdMm = (value: string): string => {
  const [anio, mes, dia] = value.slice(0, 10).split("-");
  return `${dia}-${mes}-${anio}`;
};

export function cuerpoComprobante(c: Comprobante) {
  return {
    operacion: "generar_comprobante",
    tipo_de_comprobante: TIPO[c.tipo],
    serie: c.serie,
    numero: c.numero,
    sunat_transaction: 1,
    cliente_tipo_de_documento: c.clienteTipoDoc,
    cliente_numero_de_documento: c.clienteNumDoc,
    cliente_denominacion: c.clienteDenominacion,
    cliente_direccion: "",
    fecha_de_emision: fechaDdMm(c.fechaDeEmision),
    moneda: 1,
    // El boleto se imprime sin IGV (transporte de pasajeros exonerado), así que
    // el comprobante se emite igual: `tipo_de_igv` 8 y el total va a exonerada.
    porcentaje_de_igv: 0,
    total_gravada: 0,
    total_exonerada: c.total,
    total_igv: 0,
    total: c.total,
    enviar_automaticamente_a_la_sunat: true,
    enviar_automaticamente_al_cliente: false,
    formato_de_pdf: "A5",
    codigo_unico: c.codigoUnico,
    items: [
      {
        unidad_de_medida: "ZZ",
        descripcion: c.descripcion.slice(0, 250),
        cantidad: 1,
        valor_unitario: c.total,
        precio_unitario: c.total,
        subtotal: c.total,
        tipo_de_igv: 8,
        igv: 0,
        total: c.total,
        anticipo_regularizacion: false,
      },
    ],
  };
}

export function cuerpoConsulta(c: Pick<Comprobante, "tipo" | "serie" | "numero">) {
  return {
    operacion: "consultar_comprobante",
    tipo_de_comprobante: TIPO[c.tipo],
    serie: c.serie,
    numero: c.numero,
  };
}

export function cuerpoAnulacion(
  c: Pick<Comprobante, "tipo" | "serie" | "numero"> & { motivo: string }
) {
  return {
    operacion: "generar_anulacion",
    tipo_de_comprobante: TIPO[c.tipo],
    serie: c.serie,
    numero: c.numero,
    motivo: c.motivo.slice(0, 100),
  };
}

type CuerpoError = Respuesta & { errors?: string; codigo?: number };

export async function enviar(
  credenciales: Credenciales,
  body: Record<string, unknown>
): Promise<Respuesta> {
  let response: Response;

  try {
    response = await fetch(credenciales.ruta_api, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: credenciales.token_api,
      },
      body: JSON.stringify(body),
      // El límite síncrono de Netlify es 10 s: se corta antes y se reintenta.
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new NubefactError(0, "No se pudo conectar con el proveedor.");
  }

  const data = (await response.json().catch(() => null)) as CuerpoError | null;

  // Nubefact contesta 200 con `codigo` cuando la operación falló.
  if (!response.ok || data?.codigo) {
    const codigo = data?.codigo ?? 0;
    const mensaje = data?.errors ?? "El proveedor rechazó la operación.";
    throw new NubefactError(codigo, mensaje);
  }

  return data ?? {};
}
