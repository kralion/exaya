import { asAppError } from "@/lib/supabase/errors";
import { useMessageStore } from "@/stores/message-store";
import { useDeleteViaje, useViajes } from "@/shared/api/viajes/queries";
import { Button, Tag, Tooltip, Typography, theme } from "antd";
import { DataTable } from "@/components/common/data-table";
import { TableToolbar } from "@/components/common/table-toolbar";
import { TableActions } from "@/components/common/table-actions";
import { confirmDelete } from "@/components/common/confirm-delete";
import type { ColumnsType } from "antd/es/table";
import { Trash2, Edit, Bus, PlusCircle } from "lucide-react";
import { useState } from "react";
import styles from "./programacion-viajes-table.module.css";

export function ProgramacionTable({
  setIdToEdit,
  setIsModalOpen,
}: {
  setIdToEdit: (id: string) => void;
  setIsModalOpen: (value: boolean) => void;
}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const {
    data: viajesPage,
    refetch,
    isLoading,
  } = useViajes({
    page,
    pageSize,
    search: search || undefined,
  });
  const { mutate: deleteViajeMutation } = useDeleteViaje();
  const openMessage = useMessageStore((state) => state.openMessage);
  const { token } = theme.useToken();

  const handleDeleteViaje = (id: string) => {
    deleteViajeMutation(
      { id },
      {
        onSuccess: (response) => {
          openMessage({
            content: response.message,
            duration: 3,
            type: "success",
          });
          void refetch();
        },
        onError: (error: unknown) => {
          openMessage({
            content: asAppError(error).message,
            duration: 3,
            type: "error",
          });
        },
      }
    );
  };

  const columns: ColumnsType = [
    {
      title: "Ruta",
      dataIndex: "ruta",
      key: "ruta",
      render: (ruta: { ciudadOrigen: string; ciudadDestino: string }) => (
        <Typography.Text>
          {ruta.ciudadOrigen} - {ruta.ciudadDestino}
        </Typography.Text>
      ),
    },
    {
      title: "Bus",
      dataIndex: "bus",
      key: "bus",
      responsive: ["lg"],

      render: (bus: { placa: string; id: string }) => (
        <Tooltip className={styles.pointer} key={bus.id} title={bus.placa}>
          <Bus
            strokeWidth={1}
            size={25}
            style={{ color: token.colorTextSecondary }}
          />
        </Tooltip>
      ),
    },
    {
      title: "Fecha Salida",
      dataIndex: "salida",
      key: "fechaSalida",
      render: (salida: Date) =>
        new Date(salida).toLocaleDateString("es-ES", {
          weekday: "long",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }),
    },
    {
      title: "Hora Salida",
      responsive: ["lg"],
      dataIndex: "salida",
      key: "hora",
      render: (salida: string) => {
        const salidaFormatted = new Date(salida);
        return salidaFormatted.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        });
      },
    },
    {
      title: "Estado",
      responsive: ["lg"],
      key: "estado",
      dataIndex: "estado",

      render: (estado: string) => (
        <Tag
          className={styles.pill}
          color={
            estado === "DISPONIBLE"
              ? "green-inverse"
              : estado === "LLENO"
              ? "red-inverse"
              : "yellow-inverse"
          }
        >
          {estado}
        </Tag>
      ),
    },

    {
      title: "Acciones",
      dataIndex: "id",
      key: "action",
      render: (id: string) => (
        <TableActions
          items={[
            {
              key: "editar",
              label: "Editar",
              icon: <Edit size={15} />,
              onClick: () => {
                setIdToEdit(id);
                setIsModalOpen(true);
              },
            },
            {
              key: "eliminar",
              label: "Eliminar",
              icon: <Trash2 size={15} />,
              danger: true,
              onClick: () =>
                confirmDelete({
                  title: "Estás segur@ de eliminar este viaje ?",
                  onOk: () => handleDeleteViaje(id),
                }),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <>
      <TableToolbar
        searchPlaceholder="Buscar por ruta o bus"
        onSearch={(value) => {
          setSearch(value);
          setPage(1);
        }}
        actions={
          <Button
            type="primary"
            icon={<PlusCircle size={15} />}
            onClick={() => {
              setIdToEdit("");
              setIsModalOpen(true);
            }}
          >
            Crear viaje
          </Button>
        }
      />
      <DataTable
        dataSource={viajesPage?.response}
        columns={columns}
        loading={isLoading}
        rowClassName="editable-row"
        pagination={{
          current: page,
          pageSize,
          total: viajesPage?.total ?? 0,
          onChange: (nextPage, nextPageSize) => {
            setPage(nextPage);
            setPageSize(nextPageSize);
          },
        }}
      />
    </>
  );
}
