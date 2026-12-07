import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { paginationSchema, viajeSchema } from "@/schemas";
import moment from "moment-timezone";
import { TRPCError } from "@trpc/server";

export const viajesRouter = createTRPCRouter({
  getAllViajes: protectedProcedure
    .input(paginationSchema.optional())
    .query(async ({ input, ctx }) => {
      const page = input?.page ?? 1;
      const pageSize = input?.pageSize ?? 1000;
      const search = input?.search
        ? {
            OR: [
              {
                ruta: {
                  OR: [
                    {
                      ciudadOrigen: {
                        contains: input.search,
                        mode: "insensitive" as const,
                      },
                    },
                    {
                      ciudadDestino: {
                        contains: input.search,
                        mode: "insensitive" as const,
                      },
                    },
                  ],
                },
              },
              { bus: { placa: { contains: input.search } } },
            ],
          }
        : {};
      const [viajes, total] = await ctx.prisma.$transaction([
        ctx.prisma.viaje.findMany({
          where: search,
          include: {
            ruta: true,
            bus: true,
            boletos: true,
            encomiendas: true,
          },
          orderBy: { salida: "desc" },
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
        ctx.prisma.viaje.count({ where: search }),
      ]);
      return {
        status: "success",
        response: viajes,
        total,
      };
    }),

  getViajesForToday: protectedProcedure.query(async ({ ctx }) => {
    const today = moment.tz("America/Lima").startOf("day");
    const tomorrow = today.clone().add(1, "days");
    try {
      const viajesDiarios = await ctx.prisma.viaje.findMany({
        where: {
          salida: {
            gte: today.toDate(),
            lt: tomorrow.toDate(),
          },
        },
        include: {
          ruta: true,
          bus: true,
          boletos: true,
        },
      });
      return {
        status: "success",
        response: viajesDiarios,
      };
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Error al obtener los viajes",
      });
    }
  }),

  getViajesByScheduleTime: protectedProcedure
    .input(z.object({ time: z.string() }))
    .query(async ({ input, ctx }) => {
      try {
        const time = new Date(input.time);
        const viajes = await ctx.prisma.viaje.findMany({
          where: {
            salida: {
              gte: new Date(
                time.getFullYear(),
                time.getMonth(),
                time.getDate(),
                time.getHours(),
                time.getMinutes(),
                time.getSeconds()
              ),
              lt: new Date(
                time.getFullYear(),
                time.getMonth(),
                time.getDate(),
                time.getHours(),
                time.getMinutes(),
                time.getSeconds() + 1
              ),
            },
          },
          include: {
            ruta: true,
            bus: true,
            boletos: true,
            encomiendas: true,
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

  getViajesByDateAndRutaId: protectedProcedure
    .input(z.object({ date: z.string(), id: z.string() }))
    .query(async ({ input, ctx }) => {
      try {
        const date = new Date(input.date);
        const viajes = await ctx.prisma.viaje.findMany({
          where: {
            AND: [
              {
                salida: {
                  gte: new Date(
                    date.getFullYear(),
                    date.getMonth(),
                    date.getDate(),
                    0,
                    0,
                    0
                  ),
                },
              },
              {
                salida: {
                  lt: new Date(
                    date.getFullYear(),
                    date.getMonth(),
                    date.getDate(),
                    23,
                    59,
                    59
                  ),
                },
              },
              {
                rutaId: input.id,
              },
            ],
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
    }),
  getViajesByRutaDestinyAndStatus: protectedProcedure
    .input(z.object({ destiny: z.string() }))
    .query(async ({ input, ctx }) => {
      try {
        const viajes = await ctx.prisma.viaje.findMany({
          where: {
            ruta: {
              ciudadDestino: input.destiny,
            },
            estado: "DISPONIBLE",
          },
          include: {
            ruta: true,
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
  createViaje: protectedProcedure
    .input(viajeSchema)
    .mutation(async ({ input, ctx }) => {
      const existingViaje = await ctx.prisma.viaje.findFirst({
        where: {
          rutaId: input.rutaId,
          busId: input.busId,
          salida: input.salida,
        },
      });
      if (existingViaje) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Ya existe el viaje, actualice la página",
        });
      }
      try {
        await ctx.prisma.viaje.create({
          data: {
            ...input,
            conductores: {
              connect: input.conductores.map((id) => ({ id })),
            },
          },
        });
        return {
          status: "success",
          message: "Viaje creado",
        };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Error al crear viaje",
        });
      }
    }),
  deleteViajeById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const isNotAdmin = ctx.session.user.rol !== "ADMIN";
      if (isNotAdmin) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "No tienes permisos para realizar esta acción",
        });
      }
      const encomiendasExists = await ctx.prisma.encomienda.findFirst({
        where: {
          viajeId: input.id,
        },
      });
      if (encomiendasExists) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Error, este viaje contiene encomiendas",
        });
      }
      const boletosExists = await ctx.prisma.boleto.findFirst({
        where: {
          viajeId: input.id,
        },
      });
      if (boletosExists) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Error, este viaje contiene boletos",
        });
      }
      const viaje = await ctx.prisma.viaje.findUnique({
        where: { id: input.id },
        include: { boletos: true },
      });

      if (!viaje) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "El viaje no existe, actualice la página",
        });
      }

      await ctx.prisma.viaje.delete({
        where: { id: input.id },
      });

      return {
        status: "success",
        message: "Viaje eliminado",
      };
    }),
  updateViajeById: protectedProcedure
    .input(viajeSchema.extend({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      try {
        await ctx.prisma.viaje.update({
          where: { id: input.id },
          data: {
            ...input,
            conductores: {
              set: input.conductores.map((id) => ({ id })),
            },
          },
        });
        return {
          status: "success",
          message: "Viaje actualizado",
        };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Error al actualizar el viaje",
        });
      }
    }),
});
