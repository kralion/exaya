import { api, type RouterOutputs } from "@/utils/api";
import { Button, Space } from "antd";
import { DataTable } from "@/components/common/data-table";
import { TableToolbar } from "@/components/common/table-toolbar";
import { confirmDelete } from "@/components/common/confirm-delete";
import type { ColumnsType } from "antd/es/table";
import { CheckCircle, XCircle, Edit, PlusCircle, Trash2 } from "lucide-react";
import { useState } from "react";
import { ConductorForm } from "./conductor-form";

type ConductorRow = RouterOutputs["conductores"]["getAllConductores"][number];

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
  const { data: conductoresRegistrados, isLoading } =
    api.conductores.getAllConductores.useQuery();
  const [conductorIdToEdit, setConductorIdToEdit] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const utils = api.useUtils();
  const deleteConductorMutation = api.conductores.deleteConductor.useMutation({
    onSuccess: () => utils.conductores.getAllConductores.invalidate(),
  });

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
      dataIndex: "numeroLicencia",
      key: "numeroLicencia",
      responsive: ["lg"],
    },
    {
      title: "Clase",
      dataIndex: "claseLicencia",
      key: "claseLicencia",
      responsive: ["lg"],
    },
    {
      title: "Disponibilidad",
      dataIndex: "disponibilidad",
      key: "disponibilidad",
      render: (disponibilidad: boolean) =>
        disponibilidad ? (
          <CheckCircle className="text-green-500" />
        ) : (
          <XCircle className="text-red-500" />
        ),
    },
    {
      title: "Acciones",
      key: "acciones",
      render: (conductor: ConductorRow) => (
        <Space className="items-baseline gap-2">
          <Button
            title="Editar"
            icon={<Edit />}
            onClick={() => {
              setConductorIdToEdit(conductor.id);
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
                title: "Estás segur@ de eliminar a este conductor?",
                content: "Todos los datos serán eliminados",
                onOk: () =>
                  deleteConductorMutation.mutate({ id: conductor.id }),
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
        searchPlaceholder="Buscar por nombre o licencia"
        actions={
          <Button
            type="primary"
            icon={<PlusCircle size={15} />}
            onClick={() => {
              setConductorIdToEdit("");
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
