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
    all: ["Usuario", "perfil"] as const,
    me: (usuarioId: string) => ["Usuario", "perfil", usuarioId] as const,
  },
  usuarios: {
    all: ["Usuario"] as const,
    detail: (id: string) => ["Usuario", id] as const,
    page: (params: { page: number; pageSize: number; search?: string }) =>
      [
        "Usuario",
        "page",
        params.page,
        params.pageSize,
        params.search ?? "",
      ] as const,
  },
  rutas: {
    all: ["Ruta"] as const,
  },
  buses: {
    all: ["Bus"] as const,
    detail: (id: string) => ["Bus", id] as const,
  },
  sedes: {
    all: ["Sede"] as const,
    detail: (id: string) => ["Sede", id] as const,
  },
  viajes: {
    all: ["Viaje"] as const,
    detail: (id: string) => ["Viaje", id] as const,
    /** paginado con búsqueda: cada combinación es una entrada de caché distinta */
    page: (params: { page: number; pageSize: number; search?: string }) =>
      [
        "Viaje",
        "page",
        params.page,
        params.pageSize,
        params.search ?? "",
      ] as const,
    dia: (date: string) => ["Viaje", "dia", date] as const,
    /** Endpoint de sólo lectura: el viaje que pinta el mapa de asientos. */
    publico: (id: string) => ["Viaje", "publico", id] as const,
  },
  conductores: {
    all: ["Conductor"] as const,
    detail: (id: string) => ["Conductor", id] as const,
    porViaje: (viajeId: string) => ["Conductor", "viaje", viajeId] as const,
  },
  boletos: {
    all: ["Boleto"] as const,
    detail: (id: string) => ["Boleto", id] as const,
    porViaje: (viajeId: string) => ["Boleto", "viaje", viajeId] as const,
    mios: (viajeId: string, usuarioId: string) =>
      ["Boleto", "mios", viajeId, usuarioId] as const,
    ultimos6Meses: ["Boleto", "ultimos6Meses"] as const,
    asientos: (viajeId: string, estado: string) =>
      ["Boleto", "asientos", viajeId, estado] as const,
  },
  encomiendas: {
    all: ["Encomienda"] as const,
    detail: (id: string) => ["Encomienda", id] as const,
    page: (params: { page: number; pageSize: number; search?: string }) =>
      [
        "Encomienda",
        "page",
        params.page,
        params.pageSize,
        params.search ?? "",
      ] as const,
    ultimos6Meses: ["Encomienda", "ultimos6Meses"] as const,
    rastreo: (codigo: string) => ["Encomienda", "rastreo", codigo] as const,
  },
  clientes: {
    dni: (dni: string) => ["Cliente", "dni", dni] as const,
  },
  dashboard: {
    all: ["Dashboard"] as const,
    ocupacionHoy: ["Dashboard", "ocupacion-hoy"] as const,
    conteoBoletos7Dias: ["Dashboard", "boletos-7d"] as const,
    conteoEncomiendas7Dias: ["Dashboard", "encomiendas-7d"] as const,
    kpisSemanales: ["Dashboard", "kpis-semanales"] as const,
  },
} as const;
