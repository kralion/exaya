import BoletosEncomiendasTable from "./components/boletos-encomiendas-table.";
import BoletosTable from "./components/boletos-table";
import FacturasTable from "./components/facturas-table";
import { Tabs } from "antd";
import layout from "@/styles/stack.module.css";

export function Comprobantes() {
  return (
    <div className={layout.stack}>
      <Tabs
        items={[
          { key: "facturas", label: "Facturas", children: <FacturasTable /> },
          { key: "boletos", label: "Boletos", children: <BoletosTable /> },
          {
            key: "encomiendas",
            label: "Boletos encomiendas",
            children: <BoletosEncomiendasTable />,
          },
        ]}
      />
    </div>
  );
}
