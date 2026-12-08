import { useEncomiendasSinFactura } from "@/shared/api/encomiendas/queries";

import { Tag, Typography } from "antd";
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
    title: "Agencia",
    responsive: ["lg"],

    dataIndex: "viaje",
    key: "agencia",
    render: (viaje: { usuario: { sede: { agencia: string } } }) => {
      return <Text>{viaje.usuario.sede.agencia}</Text>;
    },
  },

  {
    title: "Viaje",
    responsive: ["lg"],

    key: "viaje",
    dataIndex: "viaje",
    render: (viaje: {
      ruta: { ciudadOrigen: string; ciudadDestino: string };
    }) => {
      return (
        <Text>
          {viaje.ruta.ciudadOrigen} - {viaje.ruta.ciudadDestino}
        </Text>
      );
    },
  },

  {
    title: "Fecha Emisión",

    dataIndex: "fechaEnvio",
    key: "fechaEnvio",
    render: (fechaEnvio: string) => {
      const date = new Date(fechaEnvio);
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

export default function BoletosEncomiendasTable() {
  const { data: boletas, isLoading } = useEncomiendasSinFactura();
  return (
    <div className={styles.section}>
      <div className={styles.headerRow}>
        <Title level={5}>Boletos de Encomienda Recientes</Title>
        {/* TODO: Implementar Configuracion de comprobante
        <Tooltip title="search">
          <Button
            onClick={handleConfigurar}
            shape="circle"
            icon={<LuSettings size={16} />}
          />
        </Tooltip> */}
      </div>

      <DataTable columns={columns} loading={isLoading} dataSource={boletas} />
    </div>
  );
}
