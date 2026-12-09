import { Encomiendas } from "@/features/encomiendas";
import { createFileRoute } from "@tanstack/react-router";

type EncomiendasSearch = { viajeId?: number; salida?: string };

export const Route = createFileRoute("/_app/encomiendas")({
  // Llegada desde una fila de Boletos: la encomienda se registra para ese viaje.
  validateSearch: (search: Record<string, unknown>): EncomiendasSearch => {
    const viajeId =
      typeof search.viajeId === "string" ? Number(search.viajeId) : undefined;
    return {
      viajeId:
        viajeId !== undefined && Number.isInteger(viajeId) && viajeId > 0
          ? viajeId
          : undefined,
      salida: typeof search.salida === "string" ? search.salida : undefined,
    };
  },
  component: EncomiendasPage,
});

function EncomiendasPage() {
  const { viajeId, salida } = Route.useSearch();

  return <Encomiendas viajeId={viajeId} salida={salida} />;
}
