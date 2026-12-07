import { api, type RouterOutputs } from "@/utils/api";
import { useState } from "react";
import { Button, Image, Space, Tag } from "antd";
import { DataTable } from "@/components/common/data-table";
import { TableToolbar } from "@/components/common/table-toolbar";
import { confirmDelete } from "@/components/common/confirm-delete";
import type { ColumnsType } from "antd/es/table";
import { Edit, PlusCircle, Trash2 } from "lucide-react";
import { BusForm } from "./bus-form";

type BusRow = RouterOutputs["buses"]["getAllBuses"][number];

export function BusesInformacion() {
  const { data: buses, isLoading } = api.buses.getAllBuses.useQuery();
  const [busIdToEdit, setBusIdToEdit] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const utils = api.useUtils();
  const deleteBusMutation = api.buses.deleteBus.useMutation({
    onSuccess: () => utils.buses.getAllBuses.invalidate(),
  });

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
      render: (placa: string) => <Tag className="font-semibold">{placa}</Tag>,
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
        <Space className="items-baseline gap-2">
          <Button
            title="Editar"
            icon={<Edit />}
            onClick={() => {
              setBusIdToEdit(bus.id);
              setIsModalOpen(true);
            }}
          />
          <Button
            title="Eliminar"
            icon={<Trash2 />}
            type="primary"
            danger
            onClick={() =>
              confirmDelete({
                title: "Estás segur@ de eliminar este bus?",
                onOk: () => deleteBusMutation.mutate({ id: bus.id }),
              })
            }
          />
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-3.5">
      <TableToolbar
        searchPlaceholder="Buscar por placa"
        actions={
          <Button
            type="primary"
            icon={<PlusCircle size={15} />}
            onClick={() => {
              setBusIdToEdit("");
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
