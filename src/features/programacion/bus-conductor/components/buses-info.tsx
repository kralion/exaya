import { useState } from "react";
import { Button, Image, Tag } from "antd";
import { DataTable } from "@/components/common/data-table";
import { TableToolbar } from "@/components/common/table-toolbar";
import { TableActions } from "@/components/common/table-actions";
import { confirmDelete } from "@/components/common/confirm-delete";
import type { ColumnsType } from "antd/es/table";
import { EditOutlined, PlusCircleOutlined, DeleteOutlined } from "@ant-design/icons";
import layout from "@/styles/stack.module.css";
import styles from "./bus-conductor.module.css";
import { BusForm } from "./bus-form";
import { useBuses, useDeleteBus } from "@/shared/api/bus-conductor/queries";
import type { BusRow } from "@/shared/api/bus-conductor/types";

export function BusesInformacion() {
  const { data: buses, isLoading } = useBuses();
  const [busIdToEdit, setBusIdToEdit] = useState<number | undefined>(undefined);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const deleteBusMutation = useDeleteBus();

  const columns: ColumnsType<BusRow> = [
    {
      title: "Foto",
      dataIndex: "foto",
      key: "foto",
      render: (foto: string) => (
        <Image src={foto} alt="bus" width={80} height={50} />
      ),
    },
    {
      title: "Placa",
      dataIndex: "placa",
      key: "placa",
      render: (placa: string) => <Tag className={styles.plate}>{placa}</Tag>,
    },
    {
      title: "Modelo",
      dataIndex: "modelo",
      key: "modelo",
    },
    {
      title: "Asientos",
      dataIndex: "asientos",
      key: "asientos",
      render: (asientos: number) => <Tag color="success">{asientos}</Tag>,
    },
    {
      title: "Acciones",
      key: "acciones",
      render: (bus: BusRow) => (
        <TableActions
          items={[
            {
              key: "editar",
              label: "Editar",
              icon: <EditOutlined />,
              onClick: () => {
                setBusIdToEdit(bus.id);
                setIsModalOpen(true);
              },
            },
            {
              key: "eliminar",
              label: "Eliminar",
              icon: <DeleteOutlined />,
              danger: true,
              onClick: () =>
                confirmDelete({
                  title: "Estás segur@ de eliminar este bus?",
                  onOk: () => deleteBusMutation.mutate({ id: bus.id }),
                }),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <div className={layout.stackTight}>
      <TableToolbar
        searchPlaceholder="Buscar por placa"
        actions={
          <Button
            type="primary"
            icon={<PlusCircleOutlined />}
            onClick={() => {
              setBusIdToEdit(undefined);
              setIsModalOpen(true);
            }}
          >
            Agregar bus
          </Button>
        }
      />
      <DataTable
        columns={columns}
        dataSource={buses}
        loading={isLoading}
        rowKey="id"
      />
      <BusForm
        busIdToEdit={busIdToEdit}
        isModalOpen={isModalOpen}
        setIsModalOpen={setIsModalOpen}
      />
    </div>
  );
}
