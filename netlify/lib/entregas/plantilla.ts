import type { BoletoEntrega, Empresa } from "./db";

/**
 * Contenido del correo del boleto: HTML con CSS en línea y su versión en texto.
 *
 * Es una función pura de la fila del boleto: sin `new Date()` ni datos de la
 * petición, para que el body sea idéntico entre reintentos y la clave de
 * idempotencia del proveedor no choque con `409 IDEMPOTENCY_CONFLICT`.
 *
 * Nightmail/SES no escapan HTML: todo valor interpolado pasa por `escaparHtml()`.
 */

/** Mismo texto que el reverso del boleto impreso (`travel-ticket.tsx`). */
const TERMINOS = [
  "El pasajero debe llegar al terminal al menos 1 hora antes de la salida y para postergaciones comunicar 6 horas antes.",
  "La empresa no se responsabiliza por la pérdida de equipaje.",
  "El pasajero viaja amparado por el seguro obligatorio accidentes de tránsito | SOAT-RIMAC Seguros Reaseguros.",
  "El pasajero es responsable de todos los recursos brindados al momento de la compra del boleto.",
];

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export const escaparHtml = (valor: string): string =>
  valor.replace(/[&<>"']/g, (caracter) => ESCAPES[caracter] ?? caracter);

type Fecha = { fecha: string; hora: string; diaMes: string };

/**
 * `2025-05-24T01:30:00` → `24/05/2025` + `01:30`.
 *
 * La columna es `timestamp without time zone` y siempre guardó hora de pared de
 * Lima, así que se formatean las partes tal cual: `toISOString()` o una zona
 * horaria moverían la salida 5 horas.
 */
export function fechaLima(valor: string): Fecha {
  const [dia = "", tiempo = ""] = valor.split("T");
  const [anio = "", mes = "", numero = ""] = dia.split("-");
  const [horas = "00", minutos = "00"] = tiempo.split(":");

  return {
    fecha: `${numero}/${mes}/${anio}`,
    hora: `${horas}:${minutos}`,
    diaMes: `${numero}/${mes}`,
  };
}

type Fila = { etiqueta: string; valor: string };

const filaHtml = ({ etiqueta, valor }: Fila) =>
  "<tr>" +
  '<td style="padding:6px 0;color:#8c8c8c;font-size:13px;vertical-align:top">' +
  `${escaparHtml(etiqueta)}</td>` +
  '<td style="padding:6px 0;color:#262626;font-size:13px;text-align:right;vertical-align:top">' +
  `${escaparHtml(valor)}</td>` +
  "</tr>";

export function cuerpoBoleto(boleto: BoletoEntrega, empresa: Empresa) {
  const salida = fechaLima(boleto.viaje.salida);
  const ruta = boleto.viaje.ruta;
  const pasajero =
    `${boleto.pasajero_nombres} ${boleto.pasajero_apellidos}`.trim();
  const importe = `S/ ${boleto.precio.toFixed(2)}`;
  const fiscal = [
    empresa.ruc ? `RUC ${empresa.ruc}` : null,
    empresa.razon_social,
    empresa.direccion,
  ]
    .filter(Boolean)
    .join(" · ");

  const filas: Fila[] = [
    { etiqueta: "Código", valor: boleto.codigo },
    { etiqueta: "Pasajero", valor: pasajero },
    { etiqueta: "DNI", valor: boleto.pasajero_dni },
    {
      etiqueta: "Ruta",
      valor: `${ruta.ciudad_origen} → ${ruta.ciudad_destino}`,
    },
    { etiqueta: "Terminal de salida", valor: ruta.terminal_origen },
    { etiqueta: "Terminal de llegada", valor: ruta.terminal_destino },
    { etiqueta: "Fecha de salida", valor: salida.fecha },
    { etiqueta: "Hora de salida", valor: salida.hora },
    { etiqueta: "Asiento", valor: String(boleto.asiento) },
    { etiqueta: "Importe", valor: importe },
    { etiqueta: "Método de pago", valor: boleto.metodo_pago },
  ];

  if (boleto.sede) {
    filas.push({
      etiqueta: "Agencia",
      valor: `${boleto.sede.agencia} — ${boleto.sede.agencia_ubicacion}`,
    });
  }

  const html =
    '<div style="margin:0;padding:24px;background:#f5f5f5;' +
    "font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#262626\">" +
    '<table role="presentation" cellpadding="0" cellspacing="0" width="100%" ' +
    'style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #f0f0f0;border-radius:8px">' +
    '<tr><td style="padding:24px">' +
    `<div style="font-size:18px;font-weight:600">${escaparHtml(empresa.nombre)}</div>` +
    (fiscal
      ? `<div style="margin-top:4px;color:#8c8c8c;font-size:12px">${escaparHtml(fiscal)}</div>`
      : "") +
    '<div style="margin-top:20px;font-size:14px">Tu boleto de viaje</div>' +
    '<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin-top:12px">' +
    filas.map(filaHtml).join("") +
    "</table>" +
    '<div style="margin-top:24px;font-size:12px;font-weight:600">Términos y condiciones</div>' +
    '<ul style="margin:8px 0 0;padding-left:18px;color:#595959;font-size:12px;line-height:1.6">' +
    TERMINOS.map((termino) => `<li>${escaparHtml(termino)}</li>`).join("") +
    "</ul>" +
    "</td></tr></table></div>";

  const text = [
    empresa.nombre,
    fiscal || null,
    "",
    "Tu boleto de viaje",
    "",
    ...filas.map(({ etiqueta, valor }) => `${etiqueta}: ${valor}`),
    "",
    "Términos y condiciones",
    ...TERMINOS.map((termino) => `- ${termino}`),
  ]
    .filter((linea) => linea !== null)
    .join("\n");

  return {
    subject:
      `Tu boleto ${boleto.codigo} · ${ruta.ciudad_origen} → ` +
      `${ruta.ciudad_destino} · ${salida.diaMes} ${salida.hora}`,
    html,
    text,
  };
}
