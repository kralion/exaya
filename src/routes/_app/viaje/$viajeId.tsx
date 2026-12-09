import { Manifiesto } from "@/features/boletos";
import { createFileRoute } from "@tanstack/react-router";
import { Typography } from "antd";
import layout from "@/styles/stack.module.css";

export const Route = createFileRoute("/_app/viaje/$viajeId")({
  component: ViajeDetailPage,
});

function ViajeDetailPage() {
  const { viajeId } = Route.useParams();

  return (
    <div className={layout.stack}>
      <Typography.Title level={3}>Viaje</Typography.Title>
      <Manifiesto viajeId={Number(viajeId)} />
    </div>
  );
}
