import { createTRPCRouter } from "@/server/api/trpc";
import {
  authRouter,
  boletosRouter,
  clientesRouter,
  encomiendasRouter,
  perfilRouter,
  sedesRouter,
  sharedRouter,
  usuariosRouter,
} from "@/server/api/routers";

/**
 * Lo que queda en el servidor: operaciones con `service_role` (auth.admin, RENIEC) y la
 * superficie pública sin sesión. Todo el CRUD autenticado va directo a PostgREST desde
 * `src/shared/api/*`.
 */
export const appRouter = createTRPCRouter({
  auth: authRouter,
  boletos: boletosRouter,
  clientes: clientesRouter,
  encomiendas: encomiendasRouter,
  perfil: perfilRouter,
  sedes: sedesRouter,
  shared: sharedRouter,
  usuarios: usuariosRouter,
});

// export type definition of API
export type AppRouter = typeof appRouter;
