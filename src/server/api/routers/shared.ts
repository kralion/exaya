import { z } from "zod";
import moment from "moment-timezone";
import { TRPCError } from "@trpc/server";
import { createTRPCRouter, publicProcedure } from "@/server/api/trpc";

/**
 * Reads shared by more than one feature: viajes are consumed by pasajes,
 * encomiendas, dashboard and the public ticket pages, so they live outside any
 * single feature instead of one feature importing another feature's router.
 */
export const sharedRouter = createTRPCRouter({
  getViajeById: publicProcedure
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

  getViajesByDate: publicProcedure
    .input(z.object({ date: z.string() }))
    .query(async ({ input, ctx }) => {
      try {
        const date = moment.tz(input.date, "YYYY-MM-DD", "America/Lima");
        const startOfTheDay = date.startOf("day").toDate();
        const endOfTheDay = date.clone().add(1, "day").startOf("day").toDate();
        try {
          const viajes = await ctx.prisma.viaje.findMany({
            where: {
              salida: {
                gte: startOfTheDay,
                lt: endOfTheDay,
              },
            },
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
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Error al obtener los viajes",
        });
      }
    }),
});
