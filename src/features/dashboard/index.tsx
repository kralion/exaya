import { Tabs, Space, Typography } from "antd";
import { useKpisSemanales } from "./api/queries";
import BoletosChart from "./components/boletos-chart";
import EncomiendasChart from "./components/encomiendas-chart";
import KpiGraphs from "./components/kpi-graphs";
import { OcupacionChart } from "./components/ocupacion-chart";

export function Dashboard() {
  const { data: kpisSemanales, isLoading: isLoadingKpis } = useKpisSemanales();

  return (
    <div className="space-y-6">
      <Tabs
        defaultActiveKey="reportes"
        items={[
          {
            key: "reportes",
            label: "Reportes",
            children: (
              <Space direction="vertical" size="middle" className="w-full">
                <Typography.Title level={4} className="pt-2">
                  Boletos
                </Typography.Title>
                <BoletosChart />
                <Typography.Title level={4} className="pt-2">
                  Encomiendas
                </Typography.Title>
                <EncomiendasChart />
                <Typography.Title level={4} className="pt-2">
                  Viajes de hoy
                </Typography.Title>
                <OcupacionChart />
              </Space>
            ),
          },
          {
            key: "kpis",
            label: "KPIs",
            children: (
              <KpiGraphs data={kpisSemanales} isLoading={isLoadingKpis} />
            ),
          },
        ]}
      />
    </div>
  );
}
