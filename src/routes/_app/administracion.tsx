import { BusConductor } from "@/features/programacion/bus-conductor";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/administracion")({
  component: AdministracionPage,
});

function AdministracionPage() {
  return <BusConductor />;
}
