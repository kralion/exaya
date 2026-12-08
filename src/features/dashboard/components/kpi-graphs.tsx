import { Spin, Typography } from "antd";
import { Gauge } from "@ant-design/plots";
import { useMemo } from "react";

import EmptyCustomized from "@/components/common/empty";

import type { KpisSemanales } from "../api/types";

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
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="flex min-w-0 flex-col items-center gap-2">
        <Title level={4} className="pt-2">
          Eficiencia Operativa
        </Title>
        <div className="flex h-[280px] w-full max-w-[420px] items-center justify-center">
          {isLoading ? (
            <Spin size="large" />
          ) : eficienciaOperativa === null ? (
            <EmptyCustomized />
          ) : (
            <Gauge {...gaugeConfig} />
          )}
        </div>
      </div>

      <div className="flex min-w-0 flex-col items-center gap-2">
        <Title level={4} className="pt-2">
          Utilidad Empresarial
        </Title>
        <div className="flex h-[280px] w-full max-w-[420px] items-center justify-center">
          {isLoading ? (
            <Spin size="large" />
          ) : utilidadEmpresarial === null ? (
            <EmptyCustomized />
          ) : (
            <Gauge {...gaugeConfigUtilidad} />
          )}
        </div>
      </div>

      <div className="flex min-w-0 flex-col items-center gap-2">
        <Title level={4} className="pt-2">
          Puntualidad de Viajes
        </Title>
        <div className="flex h-[280px] w-full max-w-[420px] items-center justify-center">
          {isLoading ? (
            <Spin size="large" />
          ) : puntualidadViajes === null ? (
            <EmptyCustomized />
          ) : (
            <Gauge {...gaugeConfigPuntualidad} />
          )}
        </div>
      </div>

      <div className="flex min-w-0 flex-col items-center gap-2">
        <Title level={4} className="pt-2">
          Viajes Completados
        </Title>
        <div className="flex h-[280px] w-full max-w-[420px] items-center justify-center">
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
