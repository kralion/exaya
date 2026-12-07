import { createFileRoute } from "@tanstack/react-router";
import { ComprarPasajeModal } from "@/features/pasajes";
import { api } from "@/utils/api";
import { Flex, Spin, Typography } from "antd";

export const Route = createFileRoute("/boletos/viaje/$viajeId")({
  component: BoletosViajePage,
});

function BoletosViajePage() {
  const { viajeId } = Route.useParams();
  const { data: viaje, isLoading } = api.shared.getViajeById.useQuery({
    id: viajeId,
  });

  if (isLoading) {
    return (
      <Flex vertical align="center" gap={16} style={{ paddingBlock: 48 }}>
        <Typography.Title level={2} style={{ margin: 0 }}>
          Comprar pasaje
        </Typography.Title>
        <Spin style={{ display: "block", textAlign: "center" }} />
      </Flex>
    );
  }

  const v = viaje?.response;

  return (
    <Flex vertical align="center" gap={16} style={{ paddingBlock: 48 }}>
      <Typography.Title level={2} style={{ margin: 0 }}>
        Comprar pasaje
      </Typography.Title>
      {v ? (
        <Typography.Paragraph style={{ margin: 0 }}>
          {v.ruta.ciudadOrigen} → {v.ruta.ciudadDestino} —{" "}
          {new Date(v.salida).toLocaleString("es-PE")}
        </Typography.Paragraph>
      ) : (
        <Typography.Paragraph style={{ margin: 0 }}>
          No se encontró el viaje.
        </Typography.Paragraph>
      )}
      <ComprarPasajeModal viajeId={viajeId} />
    </Flex>
  );
}
