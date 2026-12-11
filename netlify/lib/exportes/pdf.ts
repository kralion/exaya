/**
 * Renderizadores PDF de los reportes de exportes.
 *
 * jspdf + jspdf-autotable bajo el runtime de Netlify (esbuild). Se evitan los
 * caracteres fuera de WinAnsi (p. ej. "→"): las fuentes base de jspdf no los traen.
 */

import { jsPDF as JsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { formatoMoneda } from "../../../src/lib/contable/igv";

import type { ReporteViaje, ReportePeriodo } from "./reporte";

type DocConTabla = InstanceType<typeof JsPDF> & {
  lastAutoTable?: { finalY: number };
};

const MARGEN = 14;
const ALTO_PAGINA = 297;
const LIMITE_SECCION = 250;

function finalY(doc: DocConTabla): number {
  return doc.lastAutoTable?.finalY ?? 20;
}

function seccion(doc: DocConTabla, y: number, titulo: string): number {
  if (y > LIMITE_SECCION) {
    doc.addPage();
    y = 20;
  }
  doc.setFontSize(12);
  doc.setTextColor(0);
  doc.text(titulo, MARGEN, y);
  return y + 6;
}

/** Pie de pagina con paginas (se aplica al final, sobre todo el documento). */
function paginar(doc: DocConTabla) {
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(100);
    doc.text(
      `Pagina ${i} de ${totalPages}`,
      MARGEN,
      doc.internal.pageSize.height - 10
    );
  }
  doc.setTextColor(0);
}

function pieGenerado(doc: DocConTabla, y: number, generadoPor?: string) {
  if (y > ALTO_PAGINA - 20) {
    doc.addPage();
    y = 20;
  }
  doc.setFontSize(8);
  doc.setTextColor(100);
  const quien = generadoPor ? ` por ${generadoPor}` : "";
  doc.text(
    `Generado el ${new Date().toLocaleString("es-PE")}${quien}`,
    MARGEN,
    y
  );
  doc.setTextColor(0);
}

/**
 * Escribe el manifiesto completo de un viaje empezando en la parte superior de la
 * pagina actual. Lo reusar el manifiesto suelto y cada seccion del PDF de periodo.
 */
function escribirManifiesto(
  doc: DocConTabla,
  viaje: ReporteViaje,
  generadoPor?: string
) {
  doc.setFontSize(16);
  doc.setTextColor(0);
  doc.text("MANIFIESTO DE VIAJE", MARGEN, 20);
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(viaje.empresa.nombre, MARGEN, 28);
  doc.text(
    `Ruta: ${viaje.ruta_origen} - ${viaje.ruta_destino}  |  Salida: ${viaje.salida}`,
    MARGEN,
    34
  );
  if (viaje.salida_real) {
    doc.text(`Salida real: ${viaje.salida_real}`, MARGEN, 40);
  }
  doc.text(
    `Placa: ${viaje.placa}  |  Bus: ${viaje.modelo ?? "-"}  |  Estado: ${
      viaje.estado
    }  |  Viaje #${viaje.id}`,
    MARGEN,
    viaje.salida_real ? 46 : 40
  );
  doc.setTextColor(0);

  let y = viaje.salida_real ? 58 : 52;

  // Conductores
  y = seccion(doc, y, "CONDUCTORES");
  if (viaje.conductores.length) {
    autoTable(doc, {
      startY: y,
      columns: [
        { header: "DNI", dataKey: "dni" },
        { header: "Nombres", dataKey: "nombres" },
        { header: "Apellidos", dataKey: "apellidos" },
        { header: "Licencia", dataKey: "licencia" },
        { header: "Clase", dataKey: "clase" },
        { header: "Telefono", dataKey: "telefono" },
      ],
      body: viaje.conductores,
    });
    y = finalY(doc) + 10;
  } else {
    doc.text("Sin conductores asignados", MARGEN, y);
    y += 10;
  }

  // Pasajeros
  y = seccion(doc, y, "PASAJEROS (PAGADO)");
  if (viaje.pasajeros.length) {
    autoTable(doc, {
      startY: y,
      columns: [
        { header: "Asiento", dataKey: "asiento" },
        { header: "DNI", dataKey: "dni" },
        { header: "Nombres", dataKey: "nombres" },
        { header: "Apellidos", dataKey: "apellidos" },
        { header: "Boleto", dataKey: "codigo" },
        { header: "Precio", dataKey: "precio" },
        { header: "Pago", dataKey: "metodo_pago" },
        { header: "Agencia", dataKey: "agencia" },
      ],
      body: viaje.pasajeros.map((p) => ({
        ...p,
        precio: formatoMoneda(p.precio),
      })),
    });
    y = finalY(doc) + 10;
  } else {
    doc.text("Sin pasajeros pagados", MARGEN, y);
    y += 10;
  }

  // Encomiendas
  y = seccion(doc, y, "ENCOMIENDAS");
  if (viaje.encomiendas.length) {
    autoTable(doc, {
      startY: y,
      columns: [
        { header: "Bulto", dataKey: "codigo" },
        { header: "Rastreo", dataKey: "codigo_rastreo" },
        { header: "Remitente", dataKey: "remitente" },
        { header: "Destinatario", dataKey: "destinatario" },
        { header: "Destino", dataKey: "destino" },
        { header: "Precio", dataKey: "precio" },
        { header: "Pagado", dataKey: "pagado" },
        { header: "Anulado", dataKey: "anulado" },
      ],
      body: viaje.encomiendas.map((e) => ({
        ...e,
        precio: formatoMoneda(e.precio),
        pagado: e.pagado ? "Si" : "No",
        anulado: e.anulado ? "Si" : "No",
      })),
    });
    y = finalY(doc) + 10;
  } else {
    doc.text("Sin encomiendas", MARGEN, y);
    y += 10;
  }

  // Totales
  y = seccion(doc, y, "TOTALES");
  autoTable(doc, {
    startY: y,
    columns: [
      { header: "Concepto", dataKey: "concepto" },
      { header: "Importe", dataKey: "importe" },
    ],
    body: [
      { concepto: "Pasajes (n)", importe: String(viaje.boletos_pagados) },
      {
        concepto: "Pasajes (importe)",
        importe: formatoMoneda(viaje.boletos_importe),
      },
      {
        concepto: "Encomiendas (n)",
        importe: String(viaje.encomiendas_pagadas),
      },
      {
        concepto: "Encomiendas (importe)",
        importe: formatoMoneda(viaje.encomiendas_importe),
      },
      { concepto: "Gastos", importe: formatoMoneda(viaje.gastos_total) },
      {
        concepto: "Total ingresos",
        importe: formatoMoneda(viaje.total_ingresos),
      },
      {
        concepto: "Base imponible",
        importe: formatoMoneda(viaje.base_imponible),
      },
      { concepto: "IGV (18%)", importe: formatoMoneda(viaje.igv) },
      { concepto: "Ocupacion", importe: `${viaje.ocupacion_pct}%` },
    ],
  });
  y = finalY(doc) + 10;

  pieGenerado(doc, y, generadoPor);
}

/*──────────────────────────── Manifiesto ────────────────────────────*/

export function manifiestoPdf(
  viaje: ReporteViaje,
  generadoPor?: string
): Uint8Array {
  const doc = new JsPDF() as DocConTabla;
  escribirManifiesto(doc, viaje, generadoPor);
  paginar(doc);
  return new Uint8Array(doc.output("arraybuffer"));
}

/*──────────────────────────── Boletos ────────────────────────────*/

export function boletosPdf(viaje: ReporteViaje): Uint8Array {
  const doc = new JsPDF() as DocConTabla;

  doc.setFontSize(16);
  doc.text("BOLETOS DE VIAJE", MARGEN, 20);
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(viaje.empresa.nombre, MARGEN, 28);
  doc.text(
    `Ruta: ${viaje.ruta_origen} - ${viaje.ruta_destino}  |  Salida: ${viaje.salida}  |  Viaje #${viaje.id}`,
    MARGEN,
    34
  );
  doc.setTextColor(0);

  if (viaje.pasajeros.length) {
    autoTable(doc, {
      startY: 44,
      columns: [
        { header: "Asiento", dataKey: "asiento" },
        { header: "DNI", dataKey: "dni" },
        { header: "Nombres", dataKey: "nombres" },
        { header: "Apellidos", dataKey: "apellidos" },
        { header: "Boleto", dataKey: "codigo" },
        { header: "Precio", dataKey: "precio" },
        { header: "Pago", dataKey: "metodo_pago" },
        { header: "Agencia", dataKey: "agencia" },
        { header: "Fecha registro", dataKey: "fecha_registro" },
      ],
      body: viaje.pasajeros.map((p) => ({
        ...p,
        precio: formatoMoneda(p.precio),
      })),
    });
    doc.setFontSize(12);
    doc.text(
      `Total: ${formatoMoneda(viaje.boletos_importe)} (${
        viaje.boletos_pagados
      } pasajes)`,
      MARGEN,
      finalY(doc) + 10
    );
  } else {
    doc.text("Sin boletos pagados", MARGEN, 44);
  }

  paginar(doc);
  return new Uint8Array(doc.output("arraybuffer"));
}

/*──────────────────────────── Periodo ────────────────────────────*/

export function periodoPdf(
  reporte: ReportePeriodo,
  generadoPor?: string
): Uint8Array {
  const doc = new JsPDF() as DocConTabla;

  // Portada
  doc.setFontSize(20);
  doc.text("CIERRE DEL CONTADOR", MARGEN, 40);
  doc.setFontSize(12);
  doc.setTextColor(100);
  doc.text(reporte.empresa.nombre, MARGEN, 52);
  doc.text(`Periodo: ${reporte.desde} al ${reporte.hasta}`, MARGEN, 60);
  doc.text("Criterio: fecha de venta/registro de cada documento.", MARGEN, 68);
  doc.setTextColor(0);
  pieGenerado(doc, 76, generadoPor);
  doc.addPage();

  // Resumen consolidado
  doc.setFontSize(16);
  doc.text("RESUMEN CONSOLIDADO", MARGEN, 20);
  autoTable(doc, {
    startY: 30,
    columns: [
      { header: "Concepto", dataKey: "concepto" },
      { header: "Importe", dataKey: "importe" },
    ],
    body: [
      { concepto: "Viajes", importe: String(reporte.total_viajes) },
      {
        concepto: "Pasajes",
        importe: `${reporte.total_boletos} - ${formatoMoneda(
          reporte.total_importe_boletos
        )}`,
      },
      {
        concepto: "Encomiendas",
        importe: `${reporte.total_encomiendas} - ${formatoMoneda(
          reporte.total_importe_encomiendas
        )}`,
      },
      { concepto: "Gastos", importe: formatoMoneda(reporte.total_gastos) },
      {
        concepto: "Total ingresos",
        importe: formatoMoneda(reporte.total_ingresos),
      },
      {
        concepto: "Base imponible",
        importe: formatoMoneda(reporte.base_imponible),
      },
      { concepto: "IGV (18%)", importe: formatoMoneda(reporte.igv) },
    ],
  });

  let y = finalY(doc) + 12;
  if (reporte.gastos.length) {
    y = seccion(doc, y, "GASTOS DEL PERIODO");
    autoTable(doc, {
      startY: y,
      columns: [
        { header: "Viaje", dataKey: "viaje_id" },
        { header: "Categoria", dataKey: "categoria" },
        { header: "Descripcion", dataKey: "descripcion" },
        { header: "Monto", dataKey: "monto" },
        { header: "Fecha", dataKey: "fecha_gasto" },
      ],
      body: reporte.gastos.map((g) => ({
        ...g,
        descripcion: g.descripcion ?? "",
        monto: formatoMoneda(g.monto),
      })),
    });
  }
  doc.addPage();

  // Indice por ruta
  doc.setFontSize(16);
  doc.text("INDICE DE VIAJES POR RUTA", MARGEN, 20);
  const porRuta = new Map<string, ReporteViaje[]>();
  for (const viaje of reporte.viajes) {
    const clave = `${viaje.ruta_origen} - ${viaje.ruta_destino}`;
    const arr = porRuta.get(clave) ?? [];
    arr.push(viaje);
    porRuta.set(clave, arr);
  }
  if (porRuta.size) {
    autoTable(doc, {
      startY: 30,
      columns: [
        { header: "Ruta", dataKey: "ruta" },
        { header: "Viajes", dataKey: "cantidad" },
        { header: "Detalle (id - salida)", dataKey: "detalle" },
      ],
      body: [...porRuta.entries()].map(([ruta, viajes]) => ({
        ruta,
        cantidad: String(viajes.length),
        detalle: viajes.map((v) => `#${v.id} ${v.salida}`).join(" | "),
      })),
    });
  } else {
    doc.setFontSize(11);
    doc.text("Sin viajes en el periodo.", MARGEN, 32);
  }

  // Manifiesto de cada viaje, en su propia seccion
  for (const viaje of reporte.viajes) {
    doc.addPage();
    escribirManifiesto(doc, viaje, generadoPor);
  }

  paginar(doc);
  return new Uint8Array(doc.output("arraybuffer"));
}
