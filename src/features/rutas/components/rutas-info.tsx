import { useState } from "react";
import { Button, Tag } from "antd";
import { DataTable } from "@/components/common/data-table";
import { TableToolbar } from "@/components/common/table-toolbar";
import { TableActions } from "@/components/common/table-actions";
import { confirmDelete } from "@/components/common/confirm-delete";
import type { ColumnsType } from "antd/es/table";
import { EditOutlined, PlusCircleOutlined, DeleteOutlined } from "@ant-design/icons";
import layout from "@/styles/stack.module.css";
import { RutaForm } from "./ruta-form";
import { useRutas, useDeleteRuta } from "@/shared/api/rutas/queries";
import type { Ruta } from "@/shared/api/rutas/types";

export function RutasInformacion() {
  const { data: rutas, isLoading } = useRutas();
  const [rutaIdToEdit, setRutaIdToEdit] = useState<number | undefined>(undefined);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const deleteRutaMutation = useDeleteRuta();

  const columns: ColumnsType<Ruta> = [
    {
      title: "Origen",
      dataIndex: "ciudad_origen",
      key: "ciudad_origen",
    },
    {
      title: "Destino",
      dataIndex: "ciudad_destino",
      key: "ciudad_destino",
    },
    {
      title: "Terminal Origen",
      dataIndex: "terminal_origen",
      key: "terminal_origen",
    },
    {
      title: "Terminal Destino",
      dataIndex: "terminal_destino",
      key: "terminal_destino",
    },
    {
      title: "Duración (min)",
      dataIndex: "duracion_estimada",
      key: "duracion_estimada",
      render: (duracion_estimada: number) => (
        <Tag color="success">{duracion_estimada}</Tag>
      ),
    },
    {
      title: "Acciones",
      key: "acciones",
      render: (ruta: Ruta) => (
        <TableActions
          items={[
            {
              key: "editar",
              label: "Editar",
              icon: <EditOutlined />,
              onClick: () => {
                setRutaIdToEdit(ruta.id);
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
                  title: "Estás segur@ de eliminar esta ruta?",
                  onOk: () => deleteRutaMutation.mutate({ id: ruta.id }),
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
        searchPlaceholder="Buscar por origen o destino"
        actions={
          <Button
            type="primary"
            icon={<PlusCircleOutlined />}
            onClick={() => {
              setRutaIdToEdit(undefined);
              setIsModalOpen(true);
            }}
          >
            Agregar ruta
          </Button>
        }
      />
      <DataTable
        columns={columns}
        dataSource={rutas}
        loading={isLoading}
        rowKey="id"
      />
      <RutaForm
        rutaIdToEdit={rutaIdToEdit}
        isModalOpen={isModalOpen}
        setIsModalOpen={setIsModalOpen}
      />
    </div>
  );
}
