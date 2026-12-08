import { useBoletos } from "@/shared/api/boletos/queries";

import AdministracionSteps from "./components/steps";
import KpiGraphs from "./components/kpi-graphs";
import UsuariosTable from "./components/usuarios-table";
import { api } from "@/utils/api";
import { Space, Typography } from "antd";
import { useMemo, useState } from "react";

export function Administracion() {
  const [usuarioIdToEdit, setUsuarioIdToEdit] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { data: boletos, isLoading } = useBoletos();

  const { totalIncomeCurrentViaje, totalVendidos, totalAsientos } =
    useMemo(() => {
      const paid = boletos?.filter((b) => b.estado === "PAGADO") ?? [];
      const income = paid.reduce((sum, b) => sum + b.precio, 0);
      return {
        totalIncomeCurrentViaje: income,
        totalVendidos: paid.length,
        totalAsientos: 40,
      };
    }, [boletos]);

  return (
    <Space direction="vertical" size="large" className="w-full">
      <Typography.Title level={3}>Administración</Typography.Title>
      <UsuariosTable
        usuarioIdToEdit={usuarioIdToEdit}
        isModalOpen={isModalOpen}
        setUsuarioIdToEdit={setUsuarioIdToEdit}
        setIsModalOpen={setIsModalOpen}
      />
      <AdministracionSteps
        totalVendidos={totalVendidos}
        totalAsientos={totalAsientos}
        totalIncomeCurrentViaje={totalIncomeCurrentViaje}
        isLoading={isLoading}
      />
      <KpiGraphs
        totalIncome={totalIncomeCurrentViaje}
        totalAsientos={totalAsientos}
        totalVendidos={totalVendidos}
        isLoading={isLoading}
      />
    </Space>
  );
}
