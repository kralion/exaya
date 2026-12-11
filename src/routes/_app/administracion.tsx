import { BusConductor } from "@/features/programacion/bus-conductor";
import { Facturacion } from "@/features/facturacion";
import { Tabs } from "antd";
import { createFileRoute } from "@tanstack/react-router";

/**
 * Administración de la empresa: la operación (buses, conductores, rutas,
 * usuarios) y la configuración de facturación electrónica.
 *
 * La composición vive en la ruta porque una feature no importa de otra; cada una
 * sigue exponiéndose sólo por su `index.tsx`.
 */
export const Route = createFileRoute("/_app/administracion")({
  component: AdministracionPage,
});

function AdministracionPage() {
  return (
    <Tabs
      items={[
        {
          key: "operacion",
          label: "Operación",
          children: <BusConductor />,
        },
        {
          key: "facturacion",
          label: "Facturación electrónica",
          children: <Facturacion />,
        },
      ]}
    />
  );
}
