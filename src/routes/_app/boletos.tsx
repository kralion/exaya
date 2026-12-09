import { Boletos } from "@/features/boletos";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/boletos")({
  component: BoletosPage,
});

function BoletosPage() {
  return <Boletos />;
}
