import { useQuery } from "@tanstack/react-query";

import { qk } from "@/lib/supabase/keys";

import {
  fetchFechasBoletos7Dias,
  fetchFechasEncomiendas7Dias,
  fetchKpisSemanales,
  fetchOcupacionHoy,
} from "./db";
import {
  shapeConteo7Dias,
  shapeKpisSemanales,
  shapeOcupacionHoy,
} from "./services";
import type { ConteoDiaRow, KpisSemanales, OcupacionRow } from "./types";

export function useOcupacionHoy() {
  return useQuery<OcupacionRow[]>({
    queryKey: qk.dashboard.ocupacionHoy,
    queryFn: async () => shapeOcupacionHoy(await fetchOcupacionHoy()),
  });
}

export function useConteoBoletos7Dias() {
  return useQuery<ConteoDiaRow[]>({
    queryKey: qk.dashboard.conteoBoletos7Dias,
    queryFn: async () => shapeConteo7Dias(await fetchFechasBoletos7Dias()),
  });
}

export function useConteoEncomiendas7Dias() {
  return useQuery<ConteoDiaRow[]>({
    queryKey: qk.dashboard.conteoEncomiendas7Dias,
    queryFn: async () => shapeConteo7Dias(await fetchFechasEncomiendas7Dias()),
  });
}

export function useKpisSemanales() {
  return useQuery<KpisSemanales>({
    queryKey: qk.dashboard.kpisSemanales,
    queryFn: async () => shapeKpisSemanales(await fetchKpisSemanales()),
  });
}
