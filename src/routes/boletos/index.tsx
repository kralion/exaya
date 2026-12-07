import LandingLayout from "@/components/landing/landing-layout";
import PageContent from "@/components/landing/page-content";
import { PasajesTable } from "@/features/pasajes";
import { createFileRoute } from "@tanstack/react-router";
import { DatePicker, Flex } from "antd";
import dayjs from "dayjs";
import { useState } from "react";

export const Route = createFileRoute("/boletos/")({
  component: BoletosPublicPage,
});

function BoletosPublicPage() {
  const [dayQuery, setDayQuery] = useState(dayjs());

  return (
    <LandingLayout>
      <PageContent
        title="Boletos"
        description="Consulta los viajes disponibles y compra tu pasaje."
      >
        <Flex vertical gap={16}>
          <DatePicker
            value={dayQuery}
            onChange={(d) => d && setDayQuery(d)}
            format="DD/MM/YYYY"
          />
          <PasajesTable dayQuery={dayQuery} />
        </Flex>
      </PageContent>
    </LandingLayout>
  );
}
