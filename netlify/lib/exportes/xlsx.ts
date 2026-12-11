/**
 * Renderizadores XLSX de los reportes de exportes.
 *
 * exceljs: libro con multiples hojas, anchos de columna, formatos de moneda y filas
 * de totales.
 */

import ExcelJS from "exceljs";

import type { ReporteViaje, ReportePeriodo } from "./reporte";

const MONEDA = '"S/" #,##0';

function estiloCabecera(
  worksheet: ExcelJS.Worksheet,
  fila: number,
  cantidad: number
) {
  for (let i = 0; i < cantidad; i++) {
    const celda = worksheet.getCell(fila, i + 1);
    celda.font = { bold: true, color: { argb: "FFFFFFFF" } };
    celda.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFFA8C00" },
    };
    celda.alignment = { horizontal: "center", vertical: "middle" };
    celda.border = {
      top: { style: "thin" },
      bottom: { style: "thin" },
      left: { style: "thin" },
      right: { style: "thin" },
    };
  }
}

function anchoColumnas(worksheet: ExcelJS.Worksheet, anchos: number[]) {
  anchos.forEach((ancho, i) => {
    worksheet.getColumn(i + 1).width = ancho;
  });
}

/**
 * Escribe cabecera + filas y devuelve la fila siguiente a la tabla.
 * `columnasMoneda` son indices de columna (0-based) a formatear como PEN.
 */
function escribirTabla(
  worksheet: ExcelJS.Worksheet,
  inicioFila: number,
  cabeceras: string[],
  filas: unknown[][],
  columnasMoneda: number[] = []
) {
  cabeceras.forEach((c, i) => {
    worksheet.getCell(inicioFila, i + 1).value = c;
  });
  estiloCabecera(worksheet, inicioFila, cabeceras.length);

  filas.forEach((fila, i) => {
    fila.forEach((valor, j) => {
      const celda = worksheet.getCell(inicioFila + 1 + i, j + 1);
      celda.value = valor as ExcelJS.CellValue;
      if (columnasMoneda.includes(j)) celda.numFmt = MONEDA;
    });
  });

  return inicioFila + 1 + filas.length;
}

function tituloSeccion(
  worksheet: ExcelJS.Worksheet,
  fila: number,
  texto: string
) {
  const celda = worksheet.getCell(fila, 1);
  celda.value = texto;
  celda.font = { bold: true, size: 12 };
}

/*──────────────────────────── Manifiesto ────────────────────────────*/

export async function manifiestoXlsx(viaje: ReporteViaje): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Manifiesto");

  sheet.getCell("A1").value = "MANIFIESTO DE VIAJE";
  sheet.getCell("A1").font = { bold: true, size: 16 };
  sheet.getCell("A2").value = viaje.empresa.nombre;

  let fila = 4;
  fila = escribirTabla(
    sheet,
    fila,
    ["Ruta", "Salida", "Placa", "Bus", "Estado"],
    [
      [
        `${viaje.ruta_origen} - ${viaje.ruta_destino}`,
        viaje.salida,
        viaje.placa,
        viaje.modelo ?? "-",
        viaje.estado,
      ],
    ]
  );
  fila += 1;

  // Conductores
  tituloSeccion(sheet, fila, "CONDUCTORES");
  fila += 1;
  if (viaje.conductores.length) {
    fila = escribirTabla(
      sheet,
      fila,
      ["DNI", "Nombres", "Apellidos", "Licencia", "Clase", "Telefono"],
      viaje.conductores.map((c) => [
        c.dni,
        c.nombres,
        c.apellidos,
        c.licencia,
        c.clase,
        c.telefono,
      ])
    );
  } else {
    sheet.getCell(fila, 1).value = "Sin conductores asignados";
    fila += 1;
  }
  fila += 1;

  // Pasajeros
  tituloSeccion(sheet, fila, "PASAJEROS (PAGADO)");
  fila += 1;
  if (viaje.pasajeros.length) {
    fila = escribirTabla(
      sheet,
      fila,
      [
        "Asiento",
        "DNI",
        "Nombres",
        "Apellidos",
        "Boleto",
        "Precio",
        "Pago",
        "Agencia",
        "Fecha registro",
      ],
      viaje.pasajeros.map((p) => [
        p.asiento,
        p.dni,
        p.nombres,
        p.apellidos,
        p.codigo,
        p.precio,
        p.metodo_pago,
        p.agencia,
        p.fecha_registro,
      ]),
      [5]
    );
  } else {
    sheet.getCell(fila, 1).value = "Sin pasajeros pagados";
    fila += 1;
  }
  fila += 1;

  // Encomiendas
  tituloSeccion(sheet, fila, "ENCOMIENDAS");
  fila += 1;
  if (viaje.encomiendas.length) {
    fila = escribirTabla(
      sheet,
      fila,
      [
        "Bulto",
        "Rastreo",
        "Remitente",
        "Destinatario",
        "Destino",
        "Precio",
        "Pagado",
        "Anulado",
        "Fecha envio",
      ],
      viaje.encomiendas.map((e) => [
        e.codigo,
        e.codigo_rastreo,
        e.remitente,
        e.destinatario,
        e.destino,
        e.precio,
        e.pagado ? "Si" : "No",
        e.anulado ? "Si" : "No",
        e.fecha_envio,
      ]),
      [5]
    );
  } else {
    sheet.getCell(fila, 1).value = "Sin encomiendas";
    fila += 1;
  }
  fila += 1;

  // Totales
  tituloSeccion(sheet, fila, "TOTALES");
  fila += 1;
  fila = escribirTabla(
    sheet,
    fila,
    ["Concepto", "Importe"],
    [
      ["Pasajes (n)", viaje.boletos_pagados],
      ["Pasajes (importe)", viaje.boletos_importe],
      ["Encomiendas (n)", viaje.encomiendas_pagadas],
      ["Encomiendas (importe)", viaje.encomiendas_importe],
      ["Gastos", viaje.gastos_total],
      ["Total ingresos", viaje.total_ingresos],
      ["Base imponible", viaje.base_imponible],
      ["IGV (18%)", viaje.igv],
      ["Ocupacion", `${viaje.ocupacion_pct}%`],
    ]
  );

  anchoColumnas(sheet, [20, 20, 20, 20, 20, 20, 20, 20, 20]);

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer as ArrayBuffer);
}

/*──────────────────────────── Boletos ────────────────────────────*/

export async function boletosXlsx(viaje: ReporteViaje): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Boletos");

  sheet.getCell("A1").value = "BOLETOS DE VIAJE";
  sheet.getCell("A1").font = { bold: true, size: 16 };
  sheet.getCell("A2").value = viaje.empresa.nombre;

  const fin = escribirTabla(
    sheet,
    4,
    [
      "Asiento",
      "DNI",
      "Nombres",
      "Apellidos",
      "Boleto",
      "Precio",
      "Pago",
      "Agencia",
      "Fecha registro",
    ],
    viaje.pasajeros.map((p) => [
      p.asiento,
      p.dni,
      p.nombres,
      p.apellidos,
      p.codigo,
      p.precio,
      p.metodo_pago,
      p.agencia,
      p.fecha_registro,
    ]),
    [5]
  );

  sheet.getCell(fin, 1).value = "TOTAL";
  sheet.getCell(fin, 1).font = { bold: true };
  const total = sheet.getCell(fin, 6);
  total.value = viaje.boletos_importe;
  total.numFmt = MONEDA;
  total.font = { bold: true };

  anchoColumnas(sheet, [10, 12, 20, 20, 15, 15, 15, 20, 20]);

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer as ArrayBuffer);
}

/*──────────────────────────── Periodo ────────────────────────────*/

export async function periodoXlsx(reporte: ReportePeriodo): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();

  // --- Resumen ---
  const resumen = workbook.addWorksheet("Resumen");
  resumen.getCell("A1").value = "RESUMEN DEL PERIODO";
  resumen.getCell("A1").font = { bold: true, size: 16 };

  escribirTabla(
    resumen,
    3,
    ["Concepto", "Importe"],
    [
      ["Periodo", `${reporte.desde} al ${reporte.hasta}`],
      ["Empresa", reporte.empresa.nombre],
      ["Viajes", reporte.total_viajes],
      ["Pasajes", reporte.total_boletos],
      ["Importe pasajes", reporte.total_importe_boletos],
      ["Encomiendas", reporte.total_encomiendas],
      ["Importe encomiendas", reporte.total_importe_encomiendas],
      ["Gastos", reporte.total_gastos],
      ["Total ingresos", reporte.total_ingresos],
      ["Base imponible", reporte.base_imponible],
      ["IGV (18%)", reporte.igv],
      ["Total con IGV", reporte.total_con_igv],
    ]
  );
  // Filas de datos 4..15; importe en las filas de datos 4, 6, 7, 8, 9, 10 y 11.
  [4, 6, 7, 8, 9, 10, 11].forEach((indice) => {
    resumen.getCell(4 + indice, 2).numFmt = MONEDA;
  });
  anchoColumnas(resumen, [30, 30]);

  // --- Viajes ---
  const viajesSheet = workbook.addWorksheet("Viajes");
  const finViajes = escribirTabla(
    viajesSheet,
    1,
    [
      "Viaje",
      "Salida",
      "Ruta",
      "Placa",
      "Bus",
      "Estado",
      "Pasajes n",
      "Pasajes importe",
      "Encomiendas n",
      "Encomiendas importe",
      "Gastos",
      "Base imponible",
      "IGV",
      "Total",
    ],
    reporte.viajes.map((v) => [
      v.id,
      v.salida,
      `${v.ruta_origen} - ${v.ruta_destino}`,
      v.placa,
      v.modelo ?? "-",
      v.estado,
      v.boletos_pagados,
      v.boletos_importe,
      v.encomiendas_pagadas,
      v.encomiendas_importe,
      v.gastos_total,
      v.base_imponible,
      v.igv,
      v.total_ingresos,
    ]),
    [7, 9, 10, 11, 12, 13]
  );
  viajesSheet.getCell(finViajes, 1).value = "TOTALES";
  viajesSheet.getCell(finViajes, 1).font = { bold: true };
  const totalesViajes: Array<[number, number]> = [
    [7, reporte.total_boletos],
    [8, reporte.total_importe_boletos],
    [9, reporte.total_encomiendas],
    [10, reporte.total_importe_encomiendas],
    [11, reporte.total_gastos],
    [12, reporte.base_imponible],
    [13, reporte.igv],
    [14, reporte.total_ingresos],
  ];
  totalesViajes.forEach(([col, valor]) => {
    const celda = viajesSheet.getCell(finViajes, col);
    celda.value = valor;
    celda.font = { bold: true };
    if (col > 7) celda.numFmt = MONEDA;
  });
  anchoColumnas(
    viajesSheet,
    [10, 20, 30, 15, 15, 12, 12, 18, 12, 18, 12, 18, 12, 18]
  );

  // --- Boletos (uno por ticket vendido en el periodo) ---
  const boletosSheet = workbook.addWorksheet("Boletos");
  escribirTabla(
    boletosSheet,
    1,
    [
      "Viaje",
      "Asiento",
      "DNI",
      "Nombres",
      "Apellidos",
      "Boleto",
      "Precio",
      "Pago",
      "Agencia",
      "Fecha registro",
    ],
    reporte.viajes.flatMap((v) =>
      v.pasajeros.map((p) => [
        v.id,
        p.asiento,
        p.dni,
        p.nombres,
        p.apellidos,
        p.codigo,
        p.precio,
        p.metodo_pago,
        p.agencia,
        p.fecha_registro,
      ])
    ),
    [6]
  );
  anchoColumnas(boletosSheet, [10, 10, 12, 20, 20, 15, 15, 15, 20, 20]);

  // --- Encomiendas enviadas en el periodo ---
  const encomSheet = workbook.addWorksheet("Encomiendas");
  escribirTabla(
    encomSheet,
    1,
    [
      "Viaje",
      "Bulto",
      "Rastreo",
      "Remitente",
      "Destinatario",
      "Destino",
      "Precio",
      "Pagado",
      "Anulado",
      "Fecha envio",
    ],
    reporte.viajes.flatMap((v) =>
      v.encomiendas.map((e) => [
        v.id,
        e.codigo,
        e.codigo_rastreo,
        e.remitente,
        e.destinatario,
        e.destino,
        e.precio,
        e.pagado ? "Si" : "No",
        e.anulado ? "Si" : "No",
        e.fecha_envio,
      ])
    ),
    [6]
  );
  anchoColumnas(encomSheet, [10, 15, 15, 25, 25, 25, 15, 10, 10, 20]);

  // --- Gastos del periodo ---
  const gastosSheet = workbook.addWorksheet("Gastos");
  escribirTabla(
    gastosSheet,
    1,
    ["Viaje", "Categoria", "Descripcion", "Monto", "Fecha"],
    reporte.gastos.map((g) => [
      g.viaje_id,
      g.categoria,
      g.descripcion ?? "",
      g.monto,
      g.fecha_gasto,
    ]),
    [3]
  );
  anchoColumnas(gastosSheet, [10, 20, 40, 15, 20]);

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer as ArrayBuffer);
}
