import { useFacturasEncomiendas } from "@/shared/api/encomiendas/queries";

import { Tag, Tooltip, Typography } from "antd";
import { DataTable } from "@/components/common/data-table";
import type { ColumnsType } from "antd/es/table";
import styles from "./comprobantes.module.css";
const { Title, Text } = Typography;

const columns: ColumnsType = [
  {
    title: "Código",
    children: [
      {
        title: "Serie",
        dataIndex: "serie",
        key: "serie",
      },
      {
        title: "Número",
        dataIndex: "numero",
        key: "numero",
        render: (numero: number) => <Text>000{numero}</Text>,
      },
    ],
  },
  {
    title: "Razon Social",
    dataIndex: "razon_social",
    responsive: ["lg"],

    key: "razon_social",
    render: (razon_social: string) => {
      return (
        <Tooltip title={razon_social}>
          <Text>{razon_social.slice(0, 20)}</Text>
        </Tooltip>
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
    title: "Viaje",
    key: "viaje",
    dataIndex: "viaje",
    responsive: ["lg"],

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
    title: "Fecha Emisión",
    dataIndex: "fecha_envio",
    key: "fecha_envio",
    render: (fecha_envio: string) => {
      const date = new Date(fecha_envio);
      return date.toLocaleDateString("es-PE", {
        year: "numeric",
        month: "2-digit",
        day: "numeric",
      });
    },
  },
  {
    title: "Precio",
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

export default function FacturasTable() {
  const { data: facturas, isLoading } = useFacturasEncomiendas();
  return (
    <div className={styles.section}>
      <Title level={5}>Facturas Recientes</Title>

      <DataTable columns={columns} loading={isLoading} dataSource={facturas} />
    </div>
  );
}
