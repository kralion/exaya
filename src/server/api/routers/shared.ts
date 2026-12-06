import { z } from "zod";
import moment from "moment-timezone";
import { TRPCError } from "@trpc/server";
import {
  createTRPCRouter,
  protectedProcedure,
  publicProcedure,
} from "@/server/api/trpc";

/**
 * Reads shared by more than one feature: viajes are consumed by pasajes,
 * encomiendas, dashboard and the public ticket pages, so they live outside any
 * single feature instead of one feature importing another feature's router.
 */
/** Trips scheduled within one Lima calendar day. */
const dayRange = (date: string) => {
  const day = moment.tz(date, "YYYY-MM-DD", "America/Lima");
  return {
    gte: day.startOf("day").toDate(),
    lt: day.clone().add(1, "day").startOf("day").toDate(),
  };
};

export const sharedRouter = createTRPCRouter({
  /**
   * Public seat map / ticket purchase: only what /boletos and
   * /boletos/viaje/$viajeId render. No passenger data, no encomiendas and no
   * conductores, since this endpoint is reachable without a session.
   */
  getViajeById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input, ctx }) => {
      try {
        const viaje = await ctx.prisma.viaje.findUnique({
          where: { id: input.id },
          select: {
            id: true,
            salida: true,
            estado: true,
            tarifas: true,
            ruta: {
              select: { ciudadOrigen: true, ciudadDestino: true },
            },
            bus: {
              select: { asientos: true, foto: true },
            },
            boletos: {
              select: {
                id: true,
                asiento: true,
                estado: true,
                codigo: true,
                metodoPago: true,
              },
            },
          },
        });
        return {
          status: "success",
          response: viaje,
        };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Error al obtener el viaje",
        });
      }
    }),

  /**
   * Full trip for the authenticated operations UI (manifiesto, edit form):
   * includes passenger boletos, encomiendas and conductores.
   */
  getViajeByIdFull: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input, ctx }) => {
      try {
        const viaje = await ctx.prisma.viaje.findUnique({
          where: { id: input.id },
          include: {
            bus: true,
            boletos: true,
            encomiendas: true,
            conductores: true,
            ruta: true,
          },
        });
        return {
          status: "success",
          response: viaje,
        };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Error al obtener el viaje",
        });
      }
    }),

  /**
   * Public schedule for /boletos and the landing: only what the table renders.
   * No passenger data and no encomiendas, since this endpoint is reachable
   * without a session.
   */
  getViajesByDate: publicProcedure
    .input(z.object({ date: z.string() }))
    .query(async ({ input, ctx }) => {
      try {
        const viajes = await ctx.prisma.viaje.findMany({
          where: { salida: dayRange(input.date) },
          select: {
            id: true,
            salida: true,
            tarifas: true,
            ruta: {
              select: { ciudadOrigen: true, ciudadDestino: true },
            },
            bus: {
              select: { placa: true, asientos: true },
            },
            boletos: {
              select: { id: true, asiento: true, estado: true },
            },
          },
        });
        return {
          status: "success",
          response: viajes,
        };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Error al obtener los viajes",
        });
      }
    }),

  /**
   * Same day of trips with passenger and parcel data, for the authenticated
   * dashboard and the encomienda form.
   */
  getViajesByDateFull: protectedProcedure
    .input(z.object({ date: z.string() }))
    .query(async ({ input, ctx }) => {
      try {
        const viajes = await ctx.prisma.viaje.findMany({
          where: { salida: dayRange(input.date) },
          include: {
            ruta: true,
            boletos: true,
            encomiendas: true,
            bus: true,
          },
        });
        return {
          status: "success",
          response: viajes,
        };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Error al obtener los viajes",
        });
      }
    }),
});
