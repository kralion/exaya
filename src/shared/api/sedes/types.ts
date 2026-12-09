import type { Database } from "@/types/public.types";

type SedeTable = Database["public"]["Tables"]["sedes"];

export type Sede = SedeTable["Row"];
