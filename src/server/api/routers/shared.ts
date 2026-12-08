import { z } from "zod";
import { TRPCError } from "@trpc/server";
import dayjs from "dayjs";

import {
  createTRPCRouter,
  protectedProcedure,
  publicProcedure,
} from "@/server/api/trpc";
import { createSupabaseAdminClient } from "@/server/supabase/admin-client";
import { toAppError } from "@/lib/supabase/errors";

/**
 * Lecturas compartidas por más de una feature.
 *
 * Las que van sin sesión (`getViajeById`, `getViajesByDate`) usan el cliente con
 * service role a propósito: `anon` no tiene grants en `public` (§5.1 del plan), y el
 * sitio público no debe poder listar la tabla completa. La proyección es reducida, sin
 * datos de pasajeros.
 */

const SELECT_PUBLICO =
  "id,salida,estado,tarifas,Ruta(ciudadOrigen,ciudadDestino),Bus(placa,asientos,foto),Boleto(id,asiento,estado,codigo,metodoPago)";

/**
 * Forma pública del viaje. `ruta`/`bus` no son null: `rutaId`/`busId` son NOT NULL, y la
 * pantalla del mapa de asientos accede directo (`v.ruta.ciudadOrigen`).
 */
export type ViajePublicoApi = {
  id: string;
  salida: string;
  estado: string;
  tarifas: number[] | null;
  ruta: { ciudadOrigen: string; ciudadDestino: string };
  bus: { placa: string; asientos: number; foto: string };
  boletos: {
    id: string;
    asiento: number;
    estado: string;
    codigo: string;
    metodoPago: string;
  }[];
};

const toPublico = (row: unknown): ViajePublicoApi => {
  const { Ruta, Bus, Boleto, ...viaje } = row as {
    Ruta: ViajePublicoApi["ruta"];
    Bus: ViajePublicoApi["bus"];
    Boleto: ViajePublicoApi["boletos"];
  } & Omit<ViajePublicoApi, "ruta" | "bus" | "boletos">;

  return { ...viaje, ruta: Ruta, bus: Bus, boletos: Boleto ?? [] };
};

const diaRange = (date: string) => ({
  start: dayjs(date).startOf("day").format("YYYY-MM-DDTHH:mm:ss"),
  end: dayjs(date).add(1, "day").startOf("day").format("YYYY-MM-DDTHH:mm:ss"),
});

export const sharedRouter = createTRPCRouter({
  /** Mapa de asientos / compra: solo lo que pinta `/boletos`. */
  getViajeById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      const supabase = createSupabaseAdminClient();
      const { data, error } = await supabase
        .from("Viaje")
        .select(SELECT_PUBLICO)
        .eq("id", input.id)
        .maybeSingle();

      if (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: toAppError(error).message,
        });
      }

      return {
        status: "success" as const,
        response: data ? toPublico(data) : null,
      };
    }),

  /** Calendario público de viajes del día. */
  getViajesByDate: publicProcedure
    .input(z.object({ date: z.string() }))
    .query(async ({ input }) => {
      const supabase = createSupabaseAdminClient();
      const { start, end } = diaRange(input.date);

      const { data, error } = await supabase
        .from("Viaje")
        .select(SELECT_PUBLICO)
        .gte("salida", start)
        .lt("salida", end);

      if (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: toAppError(error).message,
        });
      }

      return {
        status: "success" as const,
        response: (data ?? []).map(toPublico),
      };
    }),

  /** Detalle completo para el manifiesto y la edición (requiere sesión). */
  getViajeByIdFull: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      const supabase = createSupabaseAdminClient();
      const { data, error } = await supabase
        .from("Viaje")
        .select("*,Ruta(*),Bus(*),Boleto(*),Encomienda(*),Conductor(*)")
        .eq("id", input.id)
        .maybeSingle();

      if (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: toAppError(error).message,
        });
      }

      const { Ruta, Bus, Boleto, Encomienda, Conductor, ...viaje } =
        (data ?? {}) as Record<string, unknown>;

      return {
        status: "success",
        response: data
          ? {
              ...viaje,
              ruta: Ruta ?? null,
              bus: Bus ?? null,
              boletos: Boleto ?? [],
              encomiendas: Encomienda ?? [],
              conductores: Conductor ?? [],
            }
          : null,
      };
    }),
});
