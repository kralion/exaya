import { asAppError } from "@/lib/supabase/errors";
import { useDeleteUsuario, useUsuarios } from "@/shared/api/usuarios/queries";

import { useMessageStore } from "@/stores/message-store";
import { DeleteOutlined, PlusCircleOutlined, EditOutlined } from "@ant-design/icons";

import { Alert, Avatar, Button, Tag, Typography } from "antd";
import { Link } from "@tanstack/react-router";
import { DataTable } from "@/components/common/data-table";
import { TableToolbar } from "@/components/common/table-toolbar";
import { TableActions } from "@/components/common/table-actions";
import { confirmDelete } from "@/components/common/confirm-delete";
import { useState } from "react";
import { UsuarioForm } from "./usuario-form";
import layout from "@/styles/stack.module.css";
import styles from "./bus-conductor.module.css";

import type { ColumnsType } from "antd/es/table";
const { Text } = Typography;
export default function UsuariosTable({
  usuarioIdToEdit,
  isModalOpen,
  setUsuarioIdToEdit,
  setIsModalOpen,
}: {
  usuarioIdToEdit: number | undefined;
  isModalOpen: boolean;
  setUsuarioIdToEdit: (id: number | undefined) => void;
  setIsModalOpen: (value: boolean) => void;
}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const {
    data: usuariosPage,
    isLoading,
    isError,
    refetch,
  } = useUsuarios({
    page,
    pageSize,
    search: search || undefined,
  });
  const usuarioDeleteMutation = useDeleteUsuario();
  const openMessage = useMessageStore((state) => state.openMessage);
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

  const handleDeleteUser = (id: number) => {
    usuarioDeleteMutation.mutate(
      { id },
      {
        onSuccess: (response) => {
          openMessage({
            content: response.message,
            type: "success",
            duration: 3,
          });
        },
        onError: (error: unknown) => {
          openMessage({
            content: asAppError(error).message,
            type: "error",
            duration: 3,
          });
        },
        onSettled: () => {
          void refetch();
        },
      }
    );
  };

  const columns: ColumnsType = [
    {
      title: "Foto",
      dataIndex: "foto",
      responsive: ["lg"],

      key: "foto",
      render: (foto: string) => {
        return <Avatar src={foto} size="large" shape="circle" />;
      },
    },
    {
      title: "Nombres",
      dataIndex: "nombres",
      key: "nombres",
      render: (nombres: string) => (
        <Text>{capitalizeFirstLetter(nombres)}</Text>
      ),
    },
    {
      title: "Apellidos",
      responsive: ["lg"],
      dataIndex: "apellidos",
      key: "apellidos",
      render: (apellidos: string) => (
        <Text>{capitalizeFirstLetter(apellidos)}</Text>
      ),
    },
    {
      title: "DNI",
      dataIndex: "usuario_dni",
      responsive: ["lg"],

      key: "usuario_dni",
      render: (usuario_dni: string) => (
        <Tag className={styles.plate}>{usuario_dni}</Tag>
      ),
    },
    {
      title: "Sede Asignada",

      dataIndex: "sede",
      key: "sedeDelegacion",
      render: (sede: { agencia: string }) => <Text>{sede?.agencia}</Text>,
    },
    {
      title: "Rol del Usuario",
      responsive: ["lg"],

      dataIndex: "rol",
      key: "rol",
      render: (rol: string) => (
        <Tag
          color={
            rol === "ADMIN"
              ? "gold-inverse"
              : rol === "USER"
              ? "green-inverse"
              : "blue-inverse"
          }
          className={styles.roleTag}
        >
          {rol}
        </Tag>
      ),
    },
    {
      title: "Acciones",
      key: "acciones",
      render: (record: { id: number }) => {
        return (
          <TableActions
            items={[
              {
                key: "editar",
                label: "Editar",
                icon: <EditOutlined />,
                onClick: () => {
                  setUsuarioIdToEdit(record.id);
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
                    title: "Estás segur@ de eliminar este usuario?",
                    onOk: () => handleDeleteUser(record.id),
                  }),
              },
            ]}
          />
        );
      },
    },
  ];
  return (
    <div className={layout.stack}>
      {isError && (
        <Alert
          message={
            <Text>
              Error al obtener los datos de los <Text code>Usuarios</Text> por
              favor{" "}
              <Typography.Link href=".">recargue la página</Typography.Link>. Si
              el error persiste contacte con el área de{" "}
              <Link to="/contacto">
                <Text code>Soporte</Text>
              </Link>
            </Text>
          }
          type="error"
          showIcon
        />
      )}
      <TableToolbar
        searchPlaceholder="Buscar por nombres, apellidos, DNI o correo"
        onSearch={(value) => {
          setSearch(value);
          setPage(1);
        }}
        actions={
          <Button
            type="primary"
            icon={<PlusCircleOutlined />}
            onClick={() => {
              setUsuarioIdToEdit(undefined);
              setIsModalOpen(true);
            }}
          >
            Agregar usuario
          </Button>
        }
      />
      <UsuarioForm
        usuarioIdToEdit={usuarioIdToEdit}
        isModalOpen={isModalOpen}
        setIsModalOpen={setIsModalOpen}
      />

      <DataTable
        columns={columns}
        dataSource={usuariosPage?.response}
        loading={isLoading}
        pagination={{
          current: page,
          pageSize,
          total: usuariosPage?.total ?? 0,
          onChange: (nextPage, nextPageSize) => {
            setPage(nextPage);
            setPageSize(nextPageSize);
          },
        }}
      />
    </div>
  );
}
