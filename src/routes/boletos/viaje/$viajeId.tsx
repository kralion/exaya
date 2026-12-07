import LandingLayout from "@/components/landing/landing-layout";
import PageContent from "@/components/landing/page-content";
import { ComprarPasajeModal } from "@/features/pasajes";
import { api } from "@/utils/api";
import { createFileRoute } from "@tanstack/react-router";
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
      <LandingLayout>
        <PageContent title="Comprar pasaje">
          <Spin style={{ display: "block", textAlign: "center" }} />
        </PageContent>
      </LandingLayout>
    );
  }

  const v = viaje?.response;

  return (
    <LandingLayout>
      <PageContent title="Comprar pasaje">
        <Flex vertical align="center" gap={16}>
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
      </PageContent>
    </LandingLayout>
  );
}
