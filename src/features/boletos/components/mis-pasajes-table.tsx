import { Descriptions, Tag } from "antd";
import { DataTable } from "@/components/common/data-table";
import type { ColumnsType } from "antd/es/table";
import type { TableProps } from "antd/lib/table";
import styles from "./mis-pasajes-table.module.css";

export function MisBoletosVendidosTable({
  data,
  isLoading,
}: {
  data: TableProps<any>["dataSource"];
  isLoading: boolean;
}) {
  const columns: ColumnsType = [
    {
      title: "Código",
      dataIndex: "codigo",
    },

    {
      title: "Asiento",
      dataIndex: "asiento",
      key: "asiento",
    },
    {
      title: "Pasajero",
      dataIndex: "pasajero_dni",
      key: "pasajero_dni",
    },
    {
      title: "Precio",
      key: "precio",
      dataIndex: "precio",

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

  const totalPrice: number = (data as any)?.reduce(
    (acc: number, current: { precio: number }) => acc + current.precio,
    0
  );

  const totalBoletos = data?.length;
  const comission = totalPrice * 0.15;

  return (
    <DataTable
      className={styles.table}
      pagination={false}
      loading={isLoading}
      columns={columns}
      dataSource={data}
      footer={
        data?.length
          ? () => (
              <Descriptions title={null}>
                <Descriptions.Item label="Boletos Vendidos">
                  {totalBoletos}
                </Descriptions.Item>
                <Descriptions.Item label="Total">
                  S/. {totalPrice.toFixed(2)}
                </Descriptions.Item>
                <Descriptions.Item label="Comision">
                  S/. {comission.toFixed(2)}
                </Descriptions.Item>
              </Descriptions>
            )
          : undefined
      }
    />
  );
}
