import { asAppError } from "@/lib/supabase/errors";
import {
  useDeleteEncomienda,
  useEncomiendas,
} from "@/shared/api/encomiendas/queries";

import React, { useState } from "react";
import { Button, Tag, Typography } from "antd";
import { DataTable } from "@/components/common/data-table";
import { TableToolbar } from "@/components/common/table-toolbar";
import { TableActions } from "@/components/common/table-actions";
import { confirmDelete } from "@/components/common/confirm-delete";
import { useAjustarContadorSede } from "@/shared/api/sedes/queries";
import EncomiendaDetails from "./detalles-encomienda";
import type { ColumnsType } from "antd/es/table";
import { useMessageStore } from "@/stores/message-store";
import { DeleteOutlined, EditOutlined, PlusCircleOutlined, InfoCircleOutlined } from "@ant-design/icons";
import { useSession } from "@/hooks/use-session";
import type { AnyObject } from "antd/es/_util/type";
import styles from "./table.module.css";

const { Title } = Typography;
export function EncomiendasTable({
  setEncomiendaIdToEdit,
  setIsModalOpen,
}: {
  setEncomiendaIdToEdit: (id: string) => void;
  setIsModalOpen: (value: boolean) => void;
}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [encomiendaIdToView, setEncomiendaIdToView] = useState("");
  const {
    data: encomiendasPage,
    refetch,
    isLoading,
  } = useEncomiendas({
    page,
    pageSize,
    search: search || undefined,
  });
  const openMessage = useMessageStore((state) => state.openMessage);
  const { data: session } = useSession();
  const { mutateAsync: decreaseBoletoCounter } = useAjustarContadorSede();
  const deleteEncomiendaMutation = useDeleteEncomienda();
  //TODO: Agregar columna para ver quien lo registro
  const columns: ColumnsType = [
    {
      title: "Remitente",
      dataIndex: "remitenteDni",
      key: "remitenteDni",
      responsive: ["lg"],
    },
    {
      title: "Destinatario",
      dataIndex: "destinatarioDni",
      key: "destinatarioDni",
      responsive: ["lg"],
    },

    {
      title: "Precio",
      dataIndex: "precio",
      key: "precio",
      render: (precioEnvio: number) => (
        <Tag color="blue">S/. {precioEnvio}</Tag>
      ),
    },
    {
      title: "Destino",
      dataIndex: "destino",
      key: "destino",
    },
    {
      title: "Fecha de Envío",
      responsive: ["lg"],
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
      title: "Acciones",
      dataIndex: "id",
      key: "action",
      render: (id: string) => {
        return (
          <TableActions
            items={[
              {
                key: "detalles",
                label: "Ver detalles",
                icon: <InfoCircleOutlined />,
                onClick: () => setEncomiendaIdToView(id),
              },
              {
                key: "editar",
                label: "Editar",
                icon: <EditOutlined />,
                onClick: () => {
                  setEncomiendaIdToEdit(id);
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
                    title: "Estás segur@ de eliminar esta encomienda?",
                    onOk: () => void handleDeleteEncomienda(id),
                  }),
              },
            ]}
          />
        );
      },
    },
  ];
  async function handleDeleteEncomienda(id: string) {
    deleteEncomiendaMutation.mutate(
      { id },
      {
        onSuccess: (response) => {
          openMessage({
            content: response.message,
            type: "success",
            duration: 3,
          });
          void refetch();
        },
        onError: (error: unknown) => {
          openMessage({
            content: asAppError(error).message,
            type: "error",
            duration: 3,
          });
        },
      }
    );
    await decreaseBoletoCounter({
      sedeId: session?.user.sedeId ?? "",
      campo: "contadorBoletos",
      delta: -1,
    });
  }

  return (
    <div className={styles.wrapper}>
      
      <TableToolbar
        searchPlaceholder="Buscar por DNI o código de rastreo"
        onSearch={(value) => {
          setSearch(value);
          setPage(1);
        }}
        actions={
          <Button
            type="primary"
            icon={<PlusCircleOutlined />}
            onClick={() => {
              setEncomiendaIdToEdit("");
              setIsModalOpen(true);
            }}
          >
            Agregar encomienda
          </Button>
        }
      />
      <DataTable
        dataSource={encomiendasPage?.response as AnyObject[]}
        columns={columns}
        loading={isLoading}
        pagination={{
          current: page,
          pageSize,
          total: encomiendasPage?.total ?? 0,
          onChange: (nextPage, nextPageSize) => {
            setPage(nextPage);
            setPageSize(nextPageSize);
          },
        }}
      />
      <EncomiendaDetails
        id={encomiendaIdToView}
        open={encomiendaIdToView !== ""}
        onClose={() => setEncomiendaIdToView("")}
      />
    </div>
  );
}
