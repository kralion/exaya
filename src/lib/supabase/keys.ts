/**
 * Query keys, in one place.
 *
 * tRPC invalidated by procedure name; with TanStack Query the invalidation is by key,
 * so the key is defined here and never written inline (a typo would silently stop
 * invalidating). Convention: `[tabla, ...alcance]`, most generic first.
 *
 * Se amplía feature por feature durante la migración.
 */
export const qk = {
  perfil: {
    all: ["usuarios", "perfil"] as const,
    me: (usuarioId: number) => ["usuarios", "perfil", usuarioId] as const,
  },
  usuarios: {
    all: ["usuarios"] as const,
    detail: (id: number) => ["usuarios", id] as const,
    page: (params: { page: number; pageSize: number; search?: string }) =>
      [
        "usuarios",
        "page",
        params.page,
        params.pageSize,
        params.search ?? "",
      ] as const,
  },
  rutas: {
    all: ["rutas"] as const,
    detail: (id: number) => ["rutas", id] as const,
  },
  buses: {
    all: ["buses"] as const,
    detail: (id: number) => ["buses", id] as const,
  },
  sedes: {
    all: ["sedes"] as const,
    detail: (id: number) => ["sedes", id] as const,
  },
  viajes: {
    all: ["viajes"] as const,
    detail: (id: number) => ["viajes", id] as const,
    /** Resumen contable (RPC): rango de fechas + filtros opcionales. */
    page: (params: {
      desde: string;
      hasta: string;
      ruta_id?: number | null;
      bus_id?: number | null;
      search?: string | null;
    }) =>
      [
        "viajes",
        "page",
        params.desde,
        params.hasta,
        params.ruta_id ?? "",
        params.bus_id ?? "",
        params.search ?? "",
      ] as const,
    dia: (date: string) => ["viajes", "dia", date] as const,
    /** Endpoint de sólo lectura: el viaje que pinta el mapa de asientos. */
    publico: (id: number) => ["viajes", "publico", id] as const,
    /** Gastos de un viaje (gastos_viaje). */
    gastos: (viajeId: number) => ["viajes", "gastos", viajeId] as const,
  },
  conductores: {
    all: ["conductores"] as const,
    detail: (id: number) => ["conductores", id] as const,
    porViaje: (viajeId: number) => ["conductores", "viaje", viajeId] as const,
  },
  boletos: {
    all: ["boletos"] as const,
    detail: (id: number) => ["boletos", id] as const,
    porViaje: (viajeId: number) => ["boletos", "viaje", viajeId] as const,
    mios: (viajeId: number, usuarioId: number) =>
      ["boletos", "mios", viajeId, usuarioId] as const,
    ultimos6Meses: ["boletos", "ultimos6Meses"] as const,
    asientos: (viajeId: number, estado: string) =>
      ["boletos", "asientos", viajeId, estado] as const,
  },
  facturacion: {
    configuracion: ["facturacion", "configuracion"] as const,
  },
  entregas: {
    /** Canales que el servidor tiene configurados. */
    canales: ["entregas", "canales"] as const,
    /** Historial de entregas de un boleto, del más nuevo al más viejo. */
    porBoleto: (boletoId: number) => ["entregas", "boleto", boletoId] as const,
  },
  encomiendas: {
    all: ["encomiendas"] as const,
    detail: (id: number) => ["encomiendas", id] as const,
    page: (params: { page: number; pageSize: number; fecha_envio?: string }) =>
      [
        "encomiendas",
        "page",
        params.page,
        params.pageSize,
        params.fecha_envio ?? "",
      ] as const,
    ultimos6Meses: ["encomiendas", "ultimos6Meses"] as const,
    rastreo: (codigo: string) => ["encomiendas", "rastreo", codigo] as const,
  },
  clientes: {
    dni: (dni: string) => ["clientes", "dni", dni] as const,
  },
  dashboard: {
    all: ["dashboard"] as const,
    ocupacionHoy: ["dashboard", "ocupacion-hoy"] as const,
    conteoBoletos7Dias: ["dashboard", "boletos-7d"] as const,
    conteoEncomiendas7Dias: ["dashboard", "encomiendas-7d"] as const,
    kpisSemanales: ["dashboard", "kpis-semanales"] as const,
  },
} as const;
