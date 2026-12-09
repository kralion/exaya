import { useBoletos } from "@/shared/api/boletos/queries";

import { Tag, Typography } from "antd";
import { DataTable } from "@/components/common/data-table";
import type { ColumnsType } from "antd/es/table";
import layout from "@/styles/stack.module.css";
import styles from "./comprobantes.module.css";
const { Title, Text } = Typography;
const columns: ColumnsType = [
  {
    title: "Código",
    dataIndex: "codigo",
    key: "codigo",
  },

  {
    title: "Viaje",
    key: "viaje",
    responsive: ["lg"],
    dataIndex: "viaje",
    render: (viaje: {
      ruta: { ciudad_origen: string; ciudad_destino: string };
    }) => {
      return (
        <Text>
          {viaje.ruta.ciudad_origen} - {viaje.ruta.ciudad_destino}
        </Text>
      );
    },
  },
  {
    title: "Agencia",
    dataIndex: "viaje",
    responsive: ["lg"],
    key: "agencia",
    render: (viaje: { usuario: { sede: { agencia: string } } }) => {
      return <Text>{viaje.usuario.sede.agencia}</Text>;
    },
  },
  {
    title: "DNI Cliente",
    dataIndex: "pasajero_dni",
    key: "pasajero_dni",
  },
  {
    title: "Fecha Emisión",
    dataIndex: "fecha_registro",
    key: "fecha_registro",
    render: (fecha_registro: string) => {
      const date = new Date(fecha_registro);
      return date.toLocaleDateString("es-PE", {
        year: "numeric",
        month: "2-digit",
        day: "numeric",
      });
    },
  },
  {
    title: "Precio",
    responsive: ["lg"],
    key: "precio",
    dataIndex: "precio",
    render: (precio: number) => {
      return (
        <Tag>
          {precio.toLocaleString("es-PE", {
            style: "currency",
            currency: "PEN",
          })}
        </Tag>
      );
    },
  },
];

export default function BoletosTable() {
  const { data: boletos, isLoading } = useBoletos();
  return (
    <div className={layout.stackTight}>
      <div className={styles.headerRow}>
        <Title level={5}>Boletos de Viaje Recientes</Title>
        {/* TODO: Implementar Configuracion de comprobante
        <Tooltip title="search">
          <Button
            onClick={handleConfigurar}
            shape="circle"
            icon={<LuSettings size={16} />}
          />
        </Tooltip> */}
      </div>
      <DataTable columns={columns} loading={isLoading} dataSource={boletos} />
    </div>
  );
}
