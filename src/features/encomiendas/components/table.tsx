import { asAppError } from "@/lib/supabase/errors";
import {
  useAnularEncomienda,
  useEncomiendas,
} from "@/shared/api/encomiendas/queries";

import React, { useState } from "react";
import { Button, DatePicker, Space, Tag, Typography } from "antd";
import { DataTable } from "@/components/common/data-table";
import { TableActions } from "@/components/common/table-actions";
import { confirmDelete } from "@/components/common/confirm-delete";
import EncomiendaDetails from "./detalles-encomienda";
import type { ColumnsType } from "antd/es/table";
import { useMessageStore } from "@/stores/message-store";
import { DeleteOutlined, EditOutlined, PlusCircleOutlined, InfoCircleOutlined } from "@ant-design/icons";
import { useSession } from "@/hooks/use-session";
import type { AnyObject } from "antd/es/_util/type";
import dayjs, { type Dayjs } from "dayjs";
import styles from "./table.module.css";

const { Title } = Typography;
export function EncomiendasTable({
  setEncomiendaIdToEdit,
  setIsModalOpen,
}: {
  setEncomiendaIdToEdit: (id: number | undefined) => void;
  setIsModalOpen: (value: boolean) => void;
}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [fechaEnvio, setFechaEnvio] = useState<Dayjs | null>(null);
  const [encomiendaIdToView, setEncomiendaIdToView] = useState<number | undefined>(undefined);
  const {
    data: encomiendasPage,
    refetch,
    isLoading,
  } = useEncomiendas({
    page,
    pageSize,
    fecha_envio: fechaEnvio?.format("YYYY-MM-DD"),
  });
  const openMessage = useMessageStore((state) => state.openMessage);
  const anularEncomiendaMutation = useAnularEncomienda();
  //TODO: Agregar columna para ver quien lo registro
  const columns: ColumnsType = [
    {
      title: "Remitente",
      dataIndex: "remitente_dni",
      key: "remitente_dni",
      responsive: ["lg"],
    },
    {
      title: "Destinatario",
      dataIndex: "destinatario_dni",
      key: "destinatario_dni",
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
      dataIndex: "fecha_envio",
      key: "fecha_envio",
      render: (fecha_envio: string) => {
        const date = new Date(fecha_envio);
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
      render: (id: number) => {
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
                key: "anular",
                label: "Anular",
                icon: <DeleteOutlined />,
                danger: true,
                onClick: () =>
                  confirmDelete({
                    title: "Estás segur@ de anular esta encomienda?",
                    onOk: () => void handleAnularEncomienda(id),
                  }),
              },
            ]}
          />
        );
      },
    },
  ];
  async function handleAnularEncomienda(id: number) {
    anularEncomiendaMutation.mutate(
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
  }

  return (
    <div className={styles.wrapper}>
      
      <div className={styles.toolbar}>
        <DatePicker
          placeholder="Filtrar por fecha de envío"
          onChange={(date) => {
            setFechaEnvio(date);
            setPage(1);
          }}
          className={styles.datePicker}
        />
        <Space className={styles.actions}>
          <Button
            type="primary"
            icon={<PlusCircleOutlined />}
            onClick={() => {
              setEncomiendaIdToEdit(undefined);
              setIsModalOpen(true);
            }}
          >
            Agregar encomienda
          </Button>
        </Space>
      </div>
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
        open={Boolean(encomiendaIdToView)}
        onClose={() => setEncomiendaIdToView(undefined)}
      />
    </div>
  );
}
