/**
 * Reporte de viaje y de periodo: objetos planos con totales. Sin Supabase, sin PDF.
 * Los mismos totales se usan en pdf.ts y xlsx.ts, así que ambos renderizadores
 * coinciden por construccion.
 *
 * Precios enteros en PEN. El desglose de IGV vive en `src/lib/contable/igv.ts`
 * (compartido con la pantalla `/contable`).
 */

import { splitIgv } from "../../../src/lib/contable/igv";

/** Datos mínimos de un conductor necesarios para armar el reporte. */
export type ConductorReporte = {
  conductor_dni: string;
  nombres: string;
  apellidos: string;
  numero_licencia: string;
  clase_licencia: string;
  telefono: string;
};

export type BoletoReporte = {
  asiento: number;
  pasajero_dni: string;
  pasajero_nombres: string;
  pasajero_apellidos: string;
  serie: string;
  numero: number;
  precio: number;
  metodo_pago: string;
  estado: string;
  /** Fecha de venta/registro (criterio de agrupación del cierre, decisión #1). */
  fecha_registro: string;
  /** Agencia que vendió el boleto (`sedes.agencia`), si viene embebida. */
  sede_agencia?: string | null;
};

export type EncomiendaReporte = {
  serie: string;
  numero: number;
  codigo_rastreo: string;
  remitente_nombres: string;
  remitente_apellidos: string;
  destinatario_nombres: string;
  destinatario_apellidos: string;
  destino: string;
  precio: number;
  pagado: boolean;
  anulado: boolean;
  /** Fecha de envío (criterio de agrupación del cierre, decisión #1). */
  fecha_envio: string;
};

export type GastoReporte = {
  viaje_id: number;
  categoria: string;
  descripcion: string | null;
  monto: number;
  fecha_gasto: string;
};

export type ViajeReporteInput = {
  id: number;
  salida: string;
  salida_real: string | null;
  estado: string;
  ruta_origen: string;
  ruta_destino: string;
  placa: string;
  modelo: string | null;
  asientos: number;
  conductores: ConductorReporte[];
  boletos: BoletoReporte[];
  encomiendas: EncomiendaReporte[];
  gastos?: GastoReporte[];
};

export type ReportePasajero = {
  asiento: number;
  dni: string;
  nombres: string;
  apellidos: string;
  codigo: string; // serie-numero
  precio: number;
  metodo_pago: string;
  estado: string;
  fecha_registro: string;
  agencia: string;
};

export type ReporteEncomienda = {
  codigo: string; // serie-numero
  codigo_rastreo: string;
  remitente: string;
  destinatario: string;
  destino: string;
  precio: number;
  pagado: boolean;
  anulado: boolean;
  fecha_envio: string;
};

export type ReporteConductor = {
  dni: string;
  nombres: string;
  apellidos: string;
  licencia: string;
  clase: string;
  telefono: string;
};

export type EmpresaReporte = { nombre: string; slug: string };

export type ReporteViaje = {
  id: number;
  salida: string;
  salida_real: string | null;
  estado: string;
  ruta_origen: string;
  ruta_destino: string;
  placa: string;
  modelo: string | null;
  asientos: number;
  empresa: EmpresaReporte;
  conductores: ReporteConductor[];
  pasajeros: ReportePasajero[];
  encomiendas: ReporteEncomienda[];
  gastos: GastoReporte[];
  /** Resumen financiero del viaje. */
  boletos_pagados: number;
  boletos_importe: number;
  encomiendas_pagadas: number;
  encomiendas_importe: number;
  gastos_total: number;
  total_ingresos: number;
  base_imponible: number;
  igv: number;
  ocupacion_pct: number;
};

export type ReportePeriodo = {
  desde: string;
  hasta: string;
  empresa: EmpresaReporte;
  viajes: ReporteViaje[];
  gastos: GastoReporte[];
  /** Consolidado del periodo. */
  total_viajes: number;
  total_boletos: number;
  total_importe_boletos: number;
  total_encomiendas: number;
  total_importe_encomiendas: number;
  total_gastos: number;
  total_ingresos: number;
  base_imponible: number;
  igv: number;
  total_con_igv: number;
};

/** Da forma al viaje completo para reporte. */
export function reporteViaje(
  viaje: ViajeReporteInput,
  empresa: EmpresaReporte
): ReporteViaje {
  const pagados = viaje.boletos.filter((b) => b.estado === "PAGADO");
  const encomiendasPagadas = viaje.encomiendas.filter(
    (e) => e.pagado && !e.anulado
  );

  const boletosImporte = pagados.reduce((acc, b) => acc + b.precio, 0);
  const encomiendasImporte = encomiendasPagadas.reduce(
    (acc, e) => acc + e.precio,
    0
  );
  const totalIngresos = boletosImporte + encomiendasImporte;
  const { base, igv } = splitIgv(totalIngresos);

  const ocupacion =
    viaje.asientos > 0 ? (pagados.length / viaje.asientos) * 100 : 0;

  const gastos = viaje.gastos ?? [];

  return {
    id: viaje.id,
    salida: viaje.salida,
    salida_real: viaje.salida_real,
    estado: viaje.estado,
    ruta_origen: viaje.ruta_origen,
    ruta_destino: viaje.ruta_destino,
    placa: viaje.placa,
    modelo: viaje.modelo ?? null,
    asientos: viaje.asientos,
    empresa,
    conductores: viaje.conductores.map((c) => ({
      dni: c.conductor_dni,
      nombres: c.nombres,
      apellidos: c.apellidos,
      licencia: c.numero_licencia,
      clase: c.clase_licencia,
      telefono: c.telefono,
    })),
    pasajeros: pagados.map((b) => ({
      asiento: b.asiento,
      dni: b.pasajero_dni,
      nombres: b.pasajero_nombres,
      apellidos: b.pasajero_apellidos,
      codigo: `${b.serie}-${b.numero}`,
      precio: b.precio,
      metodo_pago: b.metodo_pago,
      estado: b.estado,
      fecha_registro: b.fecha_registro,
      agencia: b.sede_agencia ?? "",
    })),
    encomiendas: viaje.encomiendas.map((e) => ({
      codigo: `${e.serie}-${e.numero}`,
      codigo_rastreo: e.codigo_rastreo,
      remitente: `${e.remitente_nombres} ${e.remitente_apellidos}`,
      destinatario: `${e.destinatario_nombres} ${e.destinatario_apellidos}`,
      destino: e.destino,
      precio: e.precio,
      pagado: e.pagado,
      anulado: e.anulado,
      fecha_envio: e.fecha_envio,
    })),
    gastos,
    boletos_pagados: pagados.length,
    boletos_importe: boletosImporte,
    encomiendas_pagadas: encomiendasPagadas.length,
    encomiendas_importe: encomiendasImporte,
    gastos_total: gastos.reduce((acc, g) => acc + g.monto, 0),
    total_ingresos: totalIngresos,
    base_imponible: base,
    igv,
    ocupacion_pct: Math.round(ocupacion * 100) / 100,
  };
}

/** Da forma al periodo completo para reporte. */
export function reportePeriodo({
  desde,
  hasta,
  empresa,
  viajes,
  gastos,
}: {
  desde: string;
  hasta: string;
  empresa: EmpresaReporte;
  viajes: ViajeReporteInput[];
  gastos: GastoReporte[];
}): ReportePeriodo {
  const reportes = viajes.map((v) => reporteViaje(v, empresa));

  const totalViajes = reportes.length;
  const totalBoletos = reportes.reduce((acc, r) => acc + r.boletos_pagados, 0);
  const totalImporteBoletos = reportes.reduce(
    (acc, r) => acc + r.boletos_importe,
    0
  );
  const totalEncomiendas = reportes.reduce(
    (acc, r) => acc + r.encomiendas_pagadas,
    0
  );
  const totalImporteEncomiendas = reportes.reduce(
    (acc, r) => acc + r.encomiendas_importe,
    0
  );
  const totalGastos = gastos.reduce((acc, g) => acc + g.monto, 0);
  const totalIngresos = totalImporteBoletos + totalImporteEncomiendas;
  const { base, igv } = splitIgv(totalIngresos);

  return {
    desde,
    hasta,
    empresa,
    viajes: reportes,
    gastos,
    total_viajes: totalViajes,
    total_boletos: totalBoletos,
    total_importe_boletos: totalImporteBoletos,
    total_encomiendas: totalEncomiendas,
    total_importe_encomiendas: totalImporteEncomiendas,
    total_gastos: totalGastos,
    total_ingresos: totalIngresos,
    base_imponible: base,
    igv,
    total_con_igv: totalIngresos,
  };
}
