import { createTRPCRouter } from "@/server/api/trpc";
import {
  authRouter,
  boletosRouter,
  clientesRouter,
  viajesRouter,
  rutasRouter,
  busesRouter,
  usuariosRouter,
  conductoresRouter,
  encomiendasRouter,
  pasajesRouter,
  sedesRouter,
  perfilRouter,
  sharedRouter,
} from "@/server/api/routers";

/**
 * This is the primary router for your server.
 *
 * All routers added in /api/routers should be manually added here.
 */
export const appRouter = createTRPCRouter({
  auth: authRouter,
  boletos: boletosRouter,
  viajes: viajesRouter,
  rutas: rutasRouter,
  usuarios: usuariosRouter,
  encomiendas: encomiendasRouter,
  pasajes: pasajesRouter,
  perfil: perfilRouter,
  sedes: sedesRouter,
  shared: sharedRouter,
  buses: busesRouter,
  clientes: clientesRouter,
  conductores: conductoresRouter,
});

// export type definition of API
export type AppRouter = typeof appRouter;
