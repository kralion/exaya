import { createFileRoute } from "@tanstack/react-router";
import { PasajesTable } from "@/features/pasajes";
import { DatePicker, Flex, Typography } from "antd";
import dayjs from "dayjs";
import { useState } from "react";

export const Route = createFileRoute("/boletos/")({
  component: BoletosPublicPage,
});

function BoletosPublicPage() {
  const [dayQuery, setDayQuery] = useState(dayjs());

  return (
    <Flex vertical gap={16} style={{ paddingBlock: 48 }}>
      <Typography.Title level={2} style={{ margin: 0 }}>
        Boletos
      </Typography.Title>
      <Typography.Text type="secondary" style={{ margin: 0, maxWidth: 640 }}>
        Consulta los viajes disponibles y compra tu pasaje.
      </Typography.Text>

      <DatePicker
        value={dayQuery}
        onChange={(d) => d && setDayQuery(d)}
        format="DD/MM/YYYY"
      />
      <PasajesTable dayQuery={dayQuery} />
    </Flex>
  );
}
