import { useViajesPorFechaCompleto } from "@/shared/api/viajes/queries";

import ControlPaneGraph from "./components/graph";

import { ProgressesCard } from "./components/progresses-card";
import { api } from "@/utils/api";
import dayjs from "dayjs";
import { Col, Row } from "antd";

export function Dashboard() {
  const { data, isLoading } = useViajesPorFechaCompleto(dayjs().format("YYYY-MM-DD"));
  const viajesDiarios = data?.response;

  return (
    <div className="space-y-6">
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <ControlPaneGraph />
        </Col>
        <Col xs={24} lg={12}>
          <ProgressesCard viajesDiarios={viajesDiarios} isLoading={isLoading} />
        </Col>
      </Row>
    </div>
  );
}
