/**
 * PDF del boleto para enviarlo por WhatsApp (A5, una sola página).
 *
 * Es una función pura de la fila del boleto y de la empresa: sin I/O y sin
 * `new Date()`, así que el archivo es el mismo entre reintentos.
 *
 * jspdf y sus fuentes base escriben **WinAnsi**: se descarta lo que esté fuera de
 * Latin-1 (un `→`, un emoji) porque se imprimiría como basura. La fecha es la
 * hora de pared de Lima que ya trae la columna (`fechaLima`), nunca `toISOString()`.
 */
import { jsPDF as JsPDF } from "jspdf";

import type { BoletoEntrega, Empresa } from "./db";
import { fechaLima } from "./plantilla";

const MARGEN = 12;

/** Lo que las fuentes base de jspdf no tienen, fuera. */
const limpio = (valor: string | null | undefined): string =>
  (valor ?? "")
    .replace(/[^\u0000-\u00FF]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export function ticketPdf(
  boleto: BoletoEntrega,
  empresa: Empresa
): Uint8Array {
  const doc = new JsPDF({ format: "a5", unit: "mm" });
  const salida = fechaLima(boleto.viaje.salida);
  const ruta = boleto.viaje.ruta;
  const fiscal = [
    empresa.ruc ? `RUC ${limpio(empresa.ruc)}` : null,
    limpio(empresa.razon_social) || null,
  ]
    .filter(Boolean)
    .join(" · ");

  let y = 16;

  const linea = (etiqueta: string, valor: string) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(140);
    doc.text(limpio(etiqueta), MARGEN, y);
    doc.setFontSize(10);
    doc.setTextColor(0);
    doc.text(limpio(valor), MARGEN + 38, y);
    y += 6;
  };

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(0);
  doc.text(limpio(empresa.nombre), MARGEN, y);
  y += 5;

  if (fiscal) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(140);
    doc.text(fiscal, MARGEN, y);
    y += 6;
  }

  doc.setFontSize(11);
  doc.setTextColor(0);
  doc.text("BOLETO DE VIAJE", MARGEN, y + 4);
  doc.setFontSize(9);
  doc.setTextColor(140);
  doc.text(limpio(boleto.codigo), MARGEN, y + 9);
  y += 18;

  linea(
    "Pasajero",
    `${boleto.pasajero_nombres} ${boleto.pasajero_apellidos}`
  );
  linea("DNI", boleto.pasajero_dni);
  linea("Ruta", `${ruta.ciudad_origen} - ${ruta.ciudad_destino}`);
  linea("Terminal de salida", ruta.terminal_origen);
  linea("Terminal de llegada", ruta.terminal_destino);
  linea("Fecha de salida", salida.fecha);
  linea("Hora de salida", salida.hora);
  linea("Asiento", String(boleto.asiento));
  linea("Importe", `S/ ${boleto.precio.toFixed(2)}`);
  linea("Método de pago", boleto.metodo_pago);

  if (boleto.sede) {
    linea(
      "Agencia",
      `${boleto.sede.agencia} - ${boleto.sede.agencia_ubicacion}`
    );
  }

  y += 4;
  doc.setFontSize(9);
  doc.setTextColor(0);
  doc.text("Presenta este boleto al momento de abordar.", MARGEN, y);
  y += 5;
  doc.setFontSize(7);
  doc.setTextColor(140);
  doc.text(
    "El pasajero debe llegar al terminal 1 hora antes de la salida.",
    MARGEN,
    y
  );

  // Copia a un Uint8Array<ArrayBuffer>: el tipo genérico de jspdf no es un
  // BlobPart cuando se sube como archivo.
  return new Uint8Array(doc.output("arraybuffer"));
}
