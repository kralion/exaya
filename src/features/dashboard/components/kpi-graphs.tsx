import { Spin, Typography } from "antd";
import { Gauge } from "@ant-design/plots";
import { useMemo } from "react";

import EmptyCustomized from "@/components/common/empty";

import type { KpisSemanales } from "../api/types";
import styles from "./kpi-graphs.module.css";

const { Title } = Typography;

type Props = {
  data?: KpisSemanales;
  isLoading: boolean;
};

export default function KpiGraphs({ data, isLoading }: Props) {
  const eficienciaOperativa = data?.eficienciaOperativa ?? null;
  const utilidadEmpresarial = data?.utilidadEmpresarial ?? null;
  const puntualidadViajes = data?.puntualidadViajes ?? null;
  const viajesCompletados = data?.viajesCompletados ?? null;

  const gaugeConfig = useMemo(() => {
    const value = eficienciaOperativa ?? 0;
    return {
      autoFit: true,
      data: {
        target: Math.min(value, 100),
        total: 100,
        name: "Eficiencia Operativa",
        thresholds: [30, 70, 100],
      },
      scale: { color: { range: ["#F4664A", "#FAAD14", "green"] } },
      style: { textContent: () => `${value.toFixed(2)}%` },
    };
  }, [eficienciaOperativa]);

  const gaugeConfigUtilidad = useMemo(() => {
    const value = utilidadEmpresarial ?? 0;
    return {
      autoFit: true,
      data: {
        target: Math.max(0, Math.min(value, 100)),
        total: 100,
        name: "Utilidad Empresarial",
        thresholds: [30, 70, 100],
      },
      scale: { color: { range: ["#F4664A", "#FAAD14", "green"] } },
      style: { textContent: () => `${value.toFixed(2)}%` },
    };
  }, [utilidadEmpresarial]);

  const gaugeConfigPuntualidad = useMemo(() => {
    const value = puntualidadViajes ?? 0;
    return {
      autoFit: true,
      data: {
        target: Math.min(value, 100),
        total: 100,
        name: "Puntualidad de Viajes",
        thresholds: [60, 80, 100],
      },
      scale: { color: { range: ["#F4664A", "#FAAD14", "green"] } },
      style: { textContent: () => `${value.toFixed(2)}%` },
    };
  }, [puntualidadViajes]);

  const gaugeConfigViajesCompletados = useMemo(() => {
    const value = viajesCompletados ?? 0;
    return {
      autoFit: true,
      data: {
        target: Math.min(value, 100),
        total: 100,
        name: "Viajes Completados",
        thresholds: [70, 90, 100],
      },
      scale: { color: { range: ["#F4664A", "#FAAD14", "green"] } },
      style: { textContent: () => `${value.toFixed(2)}%` },
    };
  }, [viajesCompletados]);

  return (
    <div className={styles.grid}>
      <div className={styles.cell}>
        <Title level={4} className={styles.title}>
          Eficiencia Operativa
        </Title>
        <div className={styles.chart}>
          {isLoading ? (
            <Spin size="large" />
          ) : eficienciaOperativa === null ? (
            <EmptyCustomized />
          ) : (
            <Gauge {...gaugeConfig} />
          )}
        </div>
      </div>

      <div className={styles.cell}>
        <Title level={4} className={styles.title}>
          Utilidad Empresarial
        </Title>
        <div className={styles.chart}>
          {isLoading ? (
            <Spin size="large" />
          ) : utilidadEmpresarial === null ? (
            <EmptyCustomized />
          ) : (
            <Gauge {...gaugeConfigUtilidad} />
          )}
        </div>
      </div>

      <div className={styles.cell}>
        <Title level={4} className={styles.title}>
          Puntualidad de Viajes
        </Title>
        <div className={styles.chart}>
          {isLoading ? (
            <Spin size="large" />
          ) : puntualidadViajes === null ? (
            <EmptyCustomized />
          ) : (
            <Gauge {...gaugeConfigPuntualidad} />
          )}
        </div>
      </div>

      <div className={styles.cell}>
        <Title level={4} className={styles.title}>
          Viajes Completados
        </Title>
        <div className={styles.chart}>
          {isLoading ? (
            <Spin size="large" />
          ) : viajesCompletados === null ? (
            <EmptyCustomized />
          ) : (
            <Gauge {...gaugeConfigViajesCompletados} />
          )}
        </div>
      </div>
    </div>
  );
}
