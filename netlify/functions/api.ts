/**
 * Superficie pública sin sesión (sólo lecturas) más las ramas autenticadas de
 * exportes (PDF/XLSX de manifiestos, boletos y cierre del contador), de
 * facturación electrónica (configuración por empresa y emisión del comprobante) y
 * de entregas (envío del boleto al pasajero y su historial).
 *
 * Las operaciones públicas no pueden ir por PostgREST desde el navegador porque `anon` no
 * tiene grants en `public` (§5.1 del plan). Las compras y registros van por PostgREST con
 * la sesión del usuario: aquí no se escribe nada.
 *
 * Las respuestas mantienen el sobre `{ status, response }` que devolvían los procedures
 * de tRPC, para que el cliente sólo cambie de transporte y no de forma.
 */
import { serviceClient } from "../lib/supabase";
import { entregas } from "../lib/entregas/router";
import { facturacion } from "../lib/facturacion/router";
import {
  ApiError,
  caller,
  fail,
  json,
  requireAdmin,
  type Perfil,
} from "../lib/auth";
import {
  fetchBoletosRango,
  fetchConductoresViajes,
  fetchEncomiendasRango,
  fetchEmpresa,
  fetchGastosRango,
  fetchResumenPeriodo,
  fetchViajeCompleto,
  type Empresa,
  type ViajeCompleto,
} from "../lib/exportes/db";
import {
  reportePeriodo,
  reporteViaje,
  type GastoReporte,
  type ReportePeriodo,
  type ReporteViaje,
  type ViajeReporteInput,
} from "../lib/exportes/reporte";
import {
  manifiestoPdf as manifiestoPdfRenderer,
  boletosPdf as boletosPdfRenderer,
  periodoPdf as periodoPdfRenderer,
} from "../lib/exportes/pdf";
import {
  manifiestoXlsx as manifiestoXlsxRenderer,
  boletosXlsx as boletosXlsxRenderer,
  periodoXlsx as periodoXlsxRenderer,
} from "../lib/exportes/xlsx";

const supabaseUrl =
  process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL ?? "";
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

/** `{ status, response }` como los procedures de tRPC. */
const ok = (response: unknown) => json({ status: "success", response });

const SELECT_PUBLICO =
  "id,salida,estado,tarifas,rutas(ciudad_origen,ciudad_destino),buses(placa,asientos,foto),boletos(id,asiento,estado,codigo,metodo_pago)";

type ViajePublico = {
  id: number;
  salida: string;
  estado: string;
  tarifas: number[] | null;
  ruta: { ciudad_origen: string; ciudad_destino: string };
  bus: { placa: string; asientos: number; foto: string };
  boletos: {
    id: number;
    asiento: number;
    estado: string;
    codigo: string;
    metodo_pago: string;
  }[];
};

/** `ruta`/`bus` no son null: `ruta_id`/`bus_id` son NOT NULL en `viajes`. */
const toPublico = (row: unknown): ViajePublico => {
  const { rutas, buses, boletos, ...viaje } = row as {
    rutas: ViajePublico["ruta"];
    buses: ViajePublico["bus"];
    boletos: ViajePublico["boletos"];
  } & Omit<ViajePublico, "ruta" | "bus" | "boletos">;

  return { ...viaje, ruta: rutas, bus: buses, boletos: boletos ?? [] };
};

async function elViaje(id: string) {
  const { data, error } = await serviceClient()
    .from("viajes")
    .select(SELECT_PUBLICO)
    .eq("id", id)
    .maybeSingle();

  if (error) return fail("UNKNOWN", error.message);
  return ok(data ? toPublico(data) : null);
}

async function losAsientos(viajeId: string, estado: string) {
  const { data, error } = await serviceClient()
    .from("boletos")
    .select("id,asiento,estado")
    .eq("estado", estado)
    .eq("viaje_id", viajeId);

  if (error) return fail("UNKNOWN", error.message);
  return ok(data);
}

async function elRastreo(codigo: string) {
  const { data, error } = await serviceClient()
    .from("encomiendas")
    .select("*,viajes(*,rutas(*))")
    .eq("codigo_rastreo", codigo)
    .limit(1)
    .maybeSingle();

  if (error) return fail("UNKNOWN", error.message);
  if (!data) return ok(null);

  const { viajes, ...encomienda } = data as Record<string, unknown> & {
    viajes?: (Record<string, unknown> & { rutas?: unknown }) | null;
  };

  return ok({
    ...encomienda,
    viaje: viajes ? { ...viajes, ruta: viajes.rutas ?? null } : null,
  });
}

async function elDni(dni: string) {
  if (!/^\d{8}$/.test(dni)) {
    return json({
      status: "error",
      help: "El DNI debe tener 8 dígitos",
    });
  }

  const url = process.env.API_RENIEC_URL;
  const token = process.env.API_RENIEC_TOKEN;
  if (!url || !token) {
    return json({ status: "error", help: "Error al validar DNI" });
  }

  try {
    const response = await fetch(`${url}${dni}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (response.status !== 200) {
      return json({ status: "error", help: "DNI no existe" });
    }

    return json({
      status: "success",
      help: "DNI Encontrado",
      data: await response.json(),
    });
  } catch {
    return json({ status: "error", help: "Error al validar DNI" });
  }
}

// ── Exportes ──────────────────────────────────────────────────────────────

const EMPRESA_FALLBACK: Empresa = {
  nombre: "Empresa de Transporte",
  slug: "empresa",
};

function archivoPdf(nombre: string, bytes: Uint8Array) {
  // Copia a un Uint8Array<ArrayBuffer>: el BodyInit del lib DOM no acepta
  // Uint8Array<ArrayBufferLike> (TS 5.7+, typed arrays genericos).
  return new Response(new Uint8Array(bytes), {
    status: 200,
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${nombre}"`,
    },
  });
}

function archivoXlsx(nombre: string, bytes: Buffer) {
  return new Response(new Uint8Array(bytes), {
    status: 200,
    headers: {
      "content-type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "content-disposition": `attachment; filename="${nombre}"`,
    },
  });
}

/** Slug ASCII para nombres de archivo: sin tildes ni espacios. */
function slugAscii(texto: string): string {
  const slug = texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "ruta";
}

/** `manifiesto-lim-tru-2025-05-24-814.pdf` (estable, ASCII-only). */
function nombreArchivoViaje(
  reporte: ReporteViaje,
  tipo: "manifiesto" | "boletos",
  extension: "pdf" | "xlsx"
) {
  const fecha = reporte.salida.slice(0, 10);
  return `${tipo}-${slugAscii(reporte.ruta_origen)}-${slugAscii(
    reporte.ruta_destino
  )}-${fecha}-${reporte.id}.${extension}`;
}

/** `contable-<empresa>-2025-05.xlsx` si el rango es un mes calendario completo. */
function nombreArchivoPeriodo(
  reporte: ReportePeriodo,
  extension: "pdf" | "xlsx"
) {
  const slug = slugAscii(reporte.empresa.slug || reporte.empresa.nombre);
  const [anio, mes] = (reporte.desde.slice(0, 7) || "-").split("-");
  const ultimoDia = Number(
    new Date(Date.UTC(Number(anio), Number(mes), 0)).getUTCDate()
  );
  const esMesCompleto =
    reporte.desde.slice(8) === "01" &&
    reporte.hasta.slice(0, 7) === reporte.desde.slice(0, 7) &&
    Number(reporte.hasta.slice(8)) === ultimoDia;

  return esMesCompleto
    ? `contable-${slug}-${reporte.desde.slice(0, 7)}.${extension}`
    : `contable-${slug}-${reporte.desde}-${reporte.hasta}.${extension}`;
}

function aGasto(g: {
  viaje_id: number;
  categoria: string;
  descripcion: string | null;
  monto: number;
  fecha_gasto: string;
}): GastoReporte {
  return {
    viaje_id: g.viaje_id,
    categoria: g.categoria,
    descripcion: g.descripcion,
    monto: g.monto,
    fecha_gasto: g.fecha_gasto,
  };
}

function agruparPorViaje<T extends { viaje_id: number | null }>(filas: T[]) {
  const mapa = new Map<number, T[]>();
  for (const fila of filas) {
    if (fila.viaje_id == null) continue;
    const arr = mapa.get(fila.viaje_id) ?? [];
    arr.push(fila);
    mapa.set(fila.viaje_id, arr);
  }
  return mapa;
}

/** De la fila embebida de PostgREST a la entrada plana del reporte. */
function inputDesdeViajeCompleto(viaje: ViajeCompleto): ViajeReporteInput {
  return {
    id: viaje.id,
    salida: viaje.salida,
    salida_real: viaje.salida_real,
    estado: viaje.estado,
    ruta_origen: viaje.ruta.ciudad_origen,
    ruta_destino: viaje.ruta.ciudad_destino,
    placa: viaje.bus.placa,
    modelo: viaje.bus.modelo ?? null,
    asientos: viaje.bus.asientos,
    conductores: viaje.conductores.map((c) => ({
      conductor_dni: c.conductor_dni,
      nombres: c.nombres,
      apellidos: c.apellidos,
      numero_licencia: c.numero_licencia,
      clase_licencia: c.clase_licencia,
      telefono: c.telefono,
    })),
    boletos: viaje.boletos.map((b) => ({
      asiento: b.asiento,
      pasajero_dni: b.pasajero_dni,
      pasajero_nombres: b.pasajero_nombres,
      pasajero_apellidos: b.pasajero_apellidos,
      serie: b.serie,
      numero: b.numero,
      precio: b.precio,
      metodo_pago: b.metodo_pago,
      estado: b.estado,
      fecha_registro: b.fecha_registro,
      sede_agencia: b.sedes?.agencia ?? null,
    })),
    encomiendas: viaje.encomiendas.map((e) => ({
      serie: e.serie,
      numero: e.numero,
      codigo_rastreo: e.codigo_rastreo,
      remitente_nombres: e.remitente_nombres,
      remitente_apellidos: e.remitente_apellidos,
      destinatario_nombres: e.destinatario_nombres,
      destinatario_apellidos: e.destinatario_apellidos,
      destino: e.destino,
      precio: e.precio,
      pagado: e.pagado,
      anulado: e.anulado,
      fecha_envio: e.fecha_envio,
    })),
    gastos: (viaje.gastos ?? []).map(aGasto),
  };
}

async function obtenerReporteViaje(
  viajeId: string,
  perfil: Perfil
): Promise<ReporteViaje> {
  const id = Number(viajeId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError("VALIDATION", "Viaje inválido");
  }

  const [viaje, empresa] = await Promise.all([
    fetchViajeCompleto({ viajeId: id, tenantId: perfil.tenant_id }),
    fetchEmpresa(perfil.tenant_id),
  ]);
  if (!viaje) throw new ApiError("NOT_FOUND", "Viaje no encontrado");

  return reporteViaje(
    inputDesdeViajeCompleto(viaje),
    empresa ?? EMPRESA_FALLBACK
  );
}

function validarRango(
  desde: string | null,
  hasta: string | null
): { desde: string; hasta: string } {
  if (!desde || !hasta) {
    throw new ApiError("VALIDATION", "Faltan desde y hasta");
  }

  const utcDe = (valor: string): number | null => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor);
    if (!m || m[1] === undefined || m[2] === undefined || m[3] === undefined) {
      return null;
    }
    const anio = Number(m[1]);
    const mes = Number(m[2]);
    const dia = Number(m[3]);
    const utc = Date.UTC(anio, mes - 1, dia);
    const fecha = new Date(utc);
    const valida =
      fecha.getUTCFullYear() === anio &&
      fecha.getUTCMonth() === mes - 1 &&
      fecha.getUTCDate() === dia;
    return valida ? utc : null;
  };

  const dDesde = utcDe(desde);
  const dHasta = utcDe(hasta);
  if (dDesde == null || dHasta == null) {
    throw new ApiError(
      "VALIDATION",
      "desde y hasta deben ser fechas YYYY-MM-DD válidas"
    );
  }

  const diferenciaDias = (dHasta - dDesde) / 86_400_000;
  if (diferenciaDias < 0) {
    throw new ApiError(
      "VALIDATION",
      "hasta debe ser mayor o igual que desde"
    );
  }
  if (diferenciaDias > 62) {
    throw new ApiError(
      "VALIDATION",
      "El rango no puede superar los 62 días"
    );
  }

  return { desde, hasta };
}

/**
 * Cierre del contador por fecha de venta/registro (decisión #1): boletos por
 * `fecha_registro`, encomiendas por `fecha_envio`, gastos por `fecha_gasto`.
 * Los viajes del cierre son los que tienen al menos un movimiento en el rango.
 */
async function obtenerReportePeriodo(
  desdeParam: string | null,
  hastaParam: string | null,
  perfil: Perfil
): Promise<ReportePeriodo> {
  const { desde, hasta } = validarRango(desdeParam, hastaParam);
  const tenantId = perfil.tenant_id;

  const [empresa, boletos, encomiendas, gastos, resumen] = await Promise.all([
    fetchEmpresa(tenantId),
    fetchBoletosRango({ tenantId, desde, hasta }),
    fetchEncomiendasRango({ tenantId, desde, hasta }),
    fetchGastosRango({ tenantId, desde, hasta }),
    fetchResumenPeriodo({ tenantId, desde, hasta }),
  ]);
  const emp = empresa ?? EMPRESA_FALLBACK;
  const gastosReporte = gastos.map(aGasto);

  // El RPC filtra por el tenant recibido en `p_tenant_id`.
  const viajeIds = resumen.map((r) => r.id).sort((a, b) => a - b);

  if (viajeIds.length === 0 && gastosReporte.length === 0) {
    return reportePeriodo({
      desde,
      hasta,
      empresa: emp,
      viajes: [],
      gastos: gastosReporte,
    });
  }

  const viajesRes = await serviceClient()
    .from("viajes")
    .select("id, salida_real, estado, bus:buses(modelo, asientos)")
    .in("id", viajeIds)
    .eq("tenant_id", tenantId);
  if (viajesRes.error) throw viajesRes.error;

  const conductores = await fetchConductoresViajes({ tenantId, viajeIds });

  const viajesDetails = (viajesRes.data ?? []) as unknown as {
    id: number;
    salida_real: string | null;
    estado: string;
    bus: { modelo: string | null; asientos: number } | null;
  }[];

  const resumenPorViaje = new Map(resumen.map((r) => [r.id, r] as const));

  const condPorViaje = agruparPorViaje(conductores);
  const boletoPorViaje = agruparPorViaje(boletos);
  const encomPorViaje = agruparPorViaje(encomiendas);
  const gastoPorViaje = agruparPorViaje(gastos);

  const viajesInput: ViajeReporteInput[] = viajesDetails.map((base) => {
    const r = resumenPorViaje.get(base.id);
    const bus = base.bus;

    return {
      id: base.id,
      salida: r?.salida ?? "",
      salida_real: base.salida_real,
      estado: base.estado,
      ruta_origen: r?.ruta_ciudad_origen ?? "",
      ruta_destino: r?.ruta_ciudad_destino ?? "",
      placa: r?.bus_placa ?? "",
      modelo: bus?.modelo ?? null,
      asientos: bus?.asientos ?? 0,
      conductores: (condPorViaje.get(base.id) ?? []).map((c) => ({
        conductor_dni: c.conductor_dni,
        nombres: c.nombres,
        apellidos: c.apellidos,
        numero_licencia: c.numero_licencia,
        clase_licencia: c.clase_licencia,
        telefono: c.telefono,
      })),
      boletos: (boletoPorViaje.get(base.id) ?? []).map((b) => ({
        asiento: b.asiento,
        pasajero_dni: b.pasajero_dni,
        pasajero_nombres: b.pasajero_nombres,
        pasajero_apellidos: b.pasajero_apellidos,
        serie: b.serie,
        numero: b.numero,
        precio: b.precio,
        metodo_pago: b.metodo_pago,
        estado: b.estado,
        fecha_registro: b.fecha_registro,
        sede_agencia: b.sedes?.agencia ?? null,
      })),
      encomiendas: (encomPorViaje.get(base.id) ?? []).map((e) => ({
        serie: e.serie,
        numero: e.numero,
        codigo_rastreo: e.codigo_rastreo,
        remitente_nombres: e.remitente_nombres,
        remitente_apellidos: e.remitente_apellidos,
        destinatario_nombres: e.destinatario_nombres,
        destinatario_apellidos: e.destinatario_apellidos,
        destino: e.destino,
        precio: e.precio,
        pagado: e.pagado,
        anulado: e.anulado,
        fecha_envio: e.fecha_envio,
      })),
      gastos: (gastoPorViaje.get(base.id) ?? []).map(aGasto),
    };
  });

  return reportePeriodo({
    desde,
    hasta,
    empresa: emp,
    viajes: viajesInput,
    gastos: gastosReporte,
  });
}

function generadoPorDe(perfil: Perfil): string {
  const nombre = `${perfil.nombres ?? ""} ${perfil.apellidos ?? ""}`.trim();
  return nombre || `usuario #${perfil.id}`;
}

async function exporteViaje(
  viajeId: string,
  perfil: Perfil,
  tipo: "manifiesto" | "boletos",
  formato: "pdf" | "xlsx"
) {
  const reporte = await obtenerReporteViaje(viajeId, perfil);

  if (tipo === "manifiesto" && formato === "pdf") {
    return archivoPdf(
      nombreArchivoViaje(reporte, tipo, formato),
      manifiestoPdfRenderer(reporte, generadoPorDe(perfil))
    );
  }
  if (tipo === "manifiesto") {
    return archivoXlsx(
      nombreArchivoViaje(reporte, tipo, formato),
      await manifiestoXlsxRenderer(reporte)
    );
  }
  if (formato === "pdf") {
    return archivoPdf(
      nombreArchivoViaje(reporte, tipo, formato),
      boletosPdfRenderer(reporte)
    );
  }
  return archivoXlsx(
    nombreArchivoViaje(reporte, tipo, formato),
    await boletosXlsxRenderer(reporte)
  );
}

async function exportePeriodo(
  desde: string | null,
  hasta: string | null,
  perfil: Perfil,
  formato: "pdf" | "xlsx"
) {
  const reporte = await obtenerReportePeriodo(desde, hasta, perfil);

  return formato === "pdf"
    ? archivoPdf(
        nombreArchivoPeriodo(reporte, formato),
        periodoPdfRenderer(reporte, generadoPorDe(perfil))
      )
    : archivoXlsx(
        nombreArchivoPeriodo(reporte, formato),
        await periodoXlsxRenderer(reporte)
      );
}

export default async (request: Request) => {
  if (!supabaseUrl || !serviceRoleKey) {
    return fail("UNKNOWN", "Falta configuración del servidor");
  }

  const { pathname } = new URL(request.url);
  // El path configurado es /api/*, así que se quita ese prefijo.
  const segments = pathname
    .replace(/^\/api\/?/, "")
    .split("/")
    .filter(Boolean);

  try {
    // ── Rama de exportes (PDF/XLSX de manifiestos, boletos, cierre del contador) ──
    if (segments[0] === "exportes" && segments[1] === "viaje" && segments[2]) {
      const viajeId = segments[2];
      const tipo = segments[3]; // manifiesto | boletos
      const formato = segments[4]; // pdf | xlsx

      const perfil = requireAdmin(await caller(request));

      if (tipo === "manifiesto" || tipo === "boletos") {
        if (formato === "pdf" || formato === "xlsx") {
          return await exporteViaje(viajeId, perfil, tipo, formato);
        }
      }
      return fail("NOT_FOUND", "Ruta no encontrada");
    }

    if (segments[0] === "exportes" && segments[1] === "periodo") {
      const formato = segments[2]; // pdf | xlsx
      const { searchParams } = new URL(request.url);
      const desde = searchParams.get("desde");
      const hasta = searchParams.get("hasta");

      const perfil = requireAdmin(await caller(request));

      if (formato === "pdf" || formato === "xlsx") {
        return await exportePeriodo(desde, hasta, perfil, formato);
      }
      return fail("NOT_FOUND", "Ruta no encontrada");
    }

    // ── Rutas públicas (sin sesión) ──
    if (segments[0] === "reniec" && segments[1]) {
      return await elDni(segments[1]);
    }

    if (segments[0] === "shared" && segments[1] === "viaje" && segments[2]) {
      return await elViaje(segments[2]);
    }

    if (segments[0] === "boletos" && segments[1] === "asientos") {
      const { searchParams } = new URL(request.url);
      const viajeId = searchParams.get("viajeId");
      const estado = searchParams.get("estado");
      if (!viajeId || !estado) {
        return fail("VALIDATION", "Faltan viajeId y estado");
      }
      return await losAsientos(viajeId, estado);
    }

    if (
      segments[0] === "encomiendas" &&
      segments[1] === "rastreo" &&
      segments[2]
    ) {
      return await elRastreo(decodeURIComponent(segments[2]));
    }

    // ── Facturación electrónica: configuración por empresa y emisión ──
    // La rama verifica la sesión y habla con Nubefact por la empresa, así que
    // el token del proveedor nunca llega al navegador.
    if (segments[0] === "facturacion") {
      return await facturacion(request, segments.slice(1));
    }

    // ── Entregas: envío del boleto al pasajero y su historial ──
    // La clave del proveedor de correos vive en el entorno del servidor: el
    // navegador sólo manda el id del boleto y, si falta, el correo.
    if (segments[0] === "entregas") {
      return await entregas(request, segments.slice(1));
    }

    return fail("NOT_FOUND", "Ruta no encontrada");
  } catch (error) {
    if (error instanceof ApiError) {
      return fail(error.code, error.message);
    }
    // PostgrestError y demás no son `Error`, así que se registran tal cual.
    console.error("api:", error);
    return fail("UNKNOWN", "Ocurrió un error inesperado.");
  }
};

export const config = { path: "/api/*" };
