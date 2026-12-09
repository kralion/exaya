import { Button, theme } from "antd";
import { DataTable } from "@/components/common/data-table";
import { TableToolbar } from "@/components/common/table-toolbar";
import { TableActions } from "@/components/common/table-actions";
import { confirmDelete } from "@/components/common/confirm-delete";
import type { ColumnsType } from "antd/es/table";
import { CheckCircleOutlined, CloseCircleOutlined, EditOutlined, PlusCircleOutlined, DeleteOutlined } from "@ant-design/icons";
import { useState } from "react";
import layout from "@/styles/stack.module.css";
import { ConductorForm } from "./conductor-form";
import {
  useConductores,
  useDeleteConductor,
} from "@/shared/api/bus-conductor/queries";
import type { ConductorRow } from "@/shared/api/bus-conductor/types";

function capitalizeFirstLetter(string: string | undefined) {
  if (string === undefined) {
    return "";
  }
  return string
    .toLowerCase()
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function ConductoresInformacion() {
  const { data: conductoresRegistrados, isLoading } = useConductores();
  const [conductorIdToEdit, setConductorIdToEdit] = useState<number | undefined>(undefined);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const deleteConductorMutation = useDeleteConductor();
  const { token } = theme.useToken();

  const columns: ColumnsType<ConductorRow> = [
    {
      title: "Nombres",
      key: "nombres",
      render: (conductor: ConductorRow) =>
        `${capitalizeFirstLetter(conductor.nombres)} ${capitalizeFirstLetter(
          conductor.apellidos
        )}`,
    },
    {
      title: "Licencia",
      dataIndex: "numero_licencia",
      key: "numero_licencia",
      responsive: ["lg"],
    },
    {
      title: "Clase",
      dataIndex: "clase_licencia",
      key: "clase_licencia",
      responsive: ["lg"],
    },
    {
      title: "Disponibilidad",
      dataIndex: "disponibilidad",
      key: "disponibilidad",
      render: (disponibilidad: boolean) =>
        disponibilidad ? (
          <CheckCircleOutlined />
        ) : (
          <CloseCircleOutlined />
        ),
    },
    {
      title: "Acciones",
      key: "acciones",
      render: (conductor: ConductorRow) => (
        <TableActions
          items={[
            {
              key: "editar",
              label: "Editar",
              icon: <EditOutlined />,
              onClick: () => {
                setConductorIdToEdit(conductor.id);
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
                  title: "Estás segur@ de eliminar a este conductor?",
                  content: "Todos los datos serán eliminados",
                  onOk: () =>
                    deleteConductorMutation.mutate({ id: conductor.id }),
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
        searchPlaceholder="Buscar por nombre o licencia"
        actions={
          <Button
            type="primary"
            icon={<PlusCircleOutlined />}
            onClick={() => {
              setConductorIdToEdit(undefined);
              setIsModalOpen(true);
            }}
          >
            Agregar conductor
          </Button>
        }
      />
      <DataTable
        columns={columns}
        dataSource={conductoresRegistrados}
        loading={isLoading}
        rowKey="id"
      />
      <ConductorForm
        conductorIdToEdit={conductorIdToEdit}
        isModalOpen={isModalOpen}
        setIsModalOpen={setIsModalOpen}
      />
    </div>
  );
}
