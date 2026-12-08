import { Tabs, Space, Typography } from "antd";
import { useKpisSemanales } from "./api/queries";
import BoletosChart from "./components/boletos-chart";
import EncomiendasChart from "./components/encomiendas-chart";
import KpiGraphs from "./components/kpi-graphs";
import { OcupacionChart } from "./components/ocupacion-chart";
import styles from "./index.module.css";

export function Dashboard() {
  const { data: kpisSemanales, isLoading: isLoadingKpis } = useKpisSemanales();

  return (
    <div className={styles.stack}>
      <Tabs
        defaultActiveKey="reportes"
        items={[
          {
            key: "reportes",
            label: "Reportes",
            children: (
              <Space direction="vertical" size="middle" className={styles.full}>
                <Typography.Title level={4} className={styles.sectionTitle}>
                  Boletos
                </Typography.Title>
                <BoletosChart />
                <Typography.Title level={4} className={styles.sectionTitle}>
                  Encomiendas
                </Typography.Title>
                <EncomiendasChart />
                <Typography.Title level={4} className={styles.sectionTitle}>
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
