import { useEncomiendasPorViaje } from "@/shared/api/encomiendas/queries";

import { Tag } from "antd";
import { DataTable } from "@/components/common/data-table";
import type { ColumnsType } from "antd/es/table";
// FIXME: Correct the columns rendered in the table
export function EncomiendasManifiestoTable({ viajeId }: { viajeId: number }) {
  const { data: encomiendas, isLoading } = useEncomiendasPorViaje(viajeId);

  const columns: ColumnsType = [
    {
      title: "Remitente",
      dataIndex: "remitente_dni",
      key: "remitente_dni",
    },
    {
      title: "Destinatario",
      dataIndex: "destinatario_dni",
      key: "destinatario_dni",
    },
    {
      title: "Descripcion",
      dataIndex: "descripcion",
      key: "descripcion",
    },
    {
      title: "Precio",
      dataIndex: "precio",
      key: "precio",
      render: (precio: number) => (
        <Tag>
          {precio.toLocaleString("es-PE", {
            style: "currency",
            currency: "PEN",
          })}
        </Tag>
      ),
    },
  ];
  return (
    <DataTable
      columns={columns}
      loading={isLoading}
      dataSource={encomiendas?.response as any}
    />
  );
}
