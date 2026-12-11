import {
  Button,
  DatePicker,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import { DeleteOutlined, EditOutlined } from "@ant-design/icons";
import { useState } from "react";
import dayjs from "dayjs";
import type { Dayjs } from "dayjs";
import { confirmDelete } from "@/components/common/confirm-delete";
import { useMessageStore } from "@/stores/message-store";
import {
  useCreateGasto,
  useDeleteGasto,
  useGastosPorViaje,
  useUpdateGasto,
} from "@/shared/api/gastos-viaje/queries";
import { GASTO_CATEGORIAS } from "@/shared/api/gastos-viaje/types";
import type { GastoViaje } from "@/shared/api/gastos-viaje/types";
import { useAuthStore } from "@/stores/auth";
import styles from "./gastos-viaje-modal.module.css";
const { Title, Text } = Typography;

type GastoFormValues = {
  categoria: string;
  monto: string | number;
  fecha_gasto: Dayjs;
  descripcion?: string;
};

const formatoFecha = (fecha: string) => dayjs(fecha).format("DD/MM/YYYY HH:mm");
const formatoMonto = (monto: number) =>
  monto.toLocaleString("es-PE", { style: "currency", currency: "PEN" });

export function GastosViaje({ viajeId }: { viajeId: number }) {
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form] = Form.useForm<GastoFormValues>();
  const openMessage = useMessageStore((state) => state.openMessage);
  const user = useAuthStore((state) => state.user);
  // Todo usuario autenticado puede registrar/corregir gastos (decisión del equipo).
  const puedeEditar = Boolean(user);

  const { data: gastos, isLoading } = useGastosPorViaje(viajeId, {
    enabled: open,
  });
  const createGasto = useCreateGasto(viajeId);
  const updateGasto = useUpdateGasto(viajeId);
  const deleteGasto = useDeleteGasto(viajeId);

  const guardando = createGasto.isLoading || updateGasto.isLoading;
  const total = gastos?.reduce((sum, g) => sum + g.monto, 0) ?? 0;

  const resetForm = () => {
    form.resetFields();
    // `fecha_gasto` arranca en ahora; al editar se carga la fecha original.
    form.setFieldValue("fecha_gasto", dayjs());
    setEditingId(null);
  };

  const handleOpen = () => {
    setOpen(true);
    resetForm();
  };

  const handleClose = () => {
    setOpen(false);
    resetForm();
  };

  const handleEdit = (gasto: GastoViaje) => {
    setEditingId(gasto.id);
    form.setFieldsValue({
      categoria: gasto.categoria,
      monto: gasto.monto,
      fecha_gasto: dayjs(gasto.fecha_gasto),
      descripcion: gasto.descripcion ?? undefined,
    });
  };

  const handleDelete = (id: number) => {
    confirmDelete({
      title: "Eliminar gasto",
      content: "¿Estás seguro de eliminar este gasto?",
      onOk: () => {
        deleteGasto.mutate(
          { id },
          {
            onSuccess: () => {
              openMessage({ content: "Gasto eliminado", type: "success" });
              if (editingId === id) resetForm();
            },
            onError: () => {
              openMessage({
                content: "No se pudo eliminar el gasto",
                type: "error",
              });
            },
          }
        );
      },
    });
  };

  const onFinish = (values: GastoFormValues) => {
    const payload = {
      categoria: values.categoria,
      monto: Number(values.monto),
      fecha_gasto: dayjs(values.fecha_gasto).format("YYYY-MM-DDTHH:mm:ss"),
      descripcion: values.descripcion?.trim() ? values.descripcion.trim() : null,
    };

    if (editingId) {
      updateGasto.mutate(
        { id: editingId, ...payload },
        {
          onSuccess: () => {
            openMessage({ content: "Gasto actualizado", type: "success" });
            resetForm();
          },
          onError: () => {
            openMessage({
              content: "No se pudo actualizar el gasto",
              type: "error",
            });
          },
        }
      );
    } else {
      createGasto.mutate(payload, {
        onSuccess: () => {
          openMessage({ content: "Gasto registrado", type: "success" });
          resetForm();
        },
        onError: () => {
          openMessage({
            content: "No se pudo registrar el gasto",
            type: "error",
          });
        },
      });
    }
  };

  const columns: ColumnsType<GastoViaje> = [
    {
      title: "Categoría",
      dataIndex: "categoria",
      key: "categoria",
    },
    {
      title: "Monto",
      dataIndex: "monto",
      key: "monto",
      render: (monto: number) => formatoMonto(monto),
    },
    {
      title: "Fecha",
      dataIndex: "fecha_gasto",
      key: "fecha_gasto",
      render: (fecha: string) => formatoFecha(fecha),
    },
    {
      title: "Descripción",
      dataIndex: "descripcion",
      key: "descripcion",
      render: (descripcion: string | null) => descripcion ?? "—",
    },
    ...(puedeEditar
      ? [
          {
            title: "Acciones",
            key: "actions",
            render: (_: unknown, record: GastoViaje) => (
              <Space size="small">
                <Button
                  size="small"
                  onClick={() => handleEdit(record)}
                  icon={<EditOutlined />}
                >
                  Editar
                </Button>
                <Button
                  size="small"
                  danger
                  onClick={() => handleDelete(record.id)}
                  icon={<DeleteOutlined />}
                >
                  Eliminar
                </Button>
              </Space>
            ),
          } satisfies ColumnsType<GastoViaje>[number],
        ]
      : []),
  ];

  return (
    <div>
      <Button type="link" htmlType="button" onClick={handleOpen}>
        Gastos
      </Button>

      <Modal
        title={
          <Space direction="vertical" className={styles.titleStack}>
            <Title level={4}>Gastos del viaje</Title>
            <Text type="secondary">
              Total: <Tag color="blue">{formatoMonto(total)}</Tag>
            </Text>
          </Space>
        }
        centered
        open={open}
        onCancel={handleClose}
        footer={null}
        width={720}
      >
        <Table<GastoViaje>
          dataSource={gastos ?? []}
          columns={columns}
          rowKey="id"
          loading={isLoading}
          size="middle"
          pagination={false}
        />

        {puedeEditar && (
          <>
            <Title level={5}>
              {editingId ? "Editar gasto" : "Registrar gasto"}
            </Title>
            <Form
              form={form}
              layout="vertical"
              name="gasto-form"
              className={styles.form}
              initialValues={{ fecha_gasto: dayjs() }}
              onFinish={onFinish}
            >
              <Form.Item
                name="categoria"
                label="Categoría"
                rules={[{ required: true, message: "Requerido" }]}
              >
                <Select placeholder="Categoría" allowClear>
                  {Object.values(GASTO_CATEGORIAS).map((categoria) => (
                    <Select.Option key={categoria} value={categoria}>
                      {categoria}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>

              <Form.Item
                name="monto"
                label="Monto (S/.)"
                rules={[
                  { required: true, message: "Requerido" },
                  {
                    pattern: /^\d+(\.\d+)?$/,
                    message: "Solo valores numéricos",
                  },
                ]}
              >
                <Input type="number" placeholder="Monto" />
              </Form.Item>

              <Form.Item
                name="fecha_gasto"
                label="Fecha del gasto"
                rules={[{ required: true, message: "Requerido" }]}
              >
                <DatePicker
                  showTime
                  use12Hours
                  minuteStep={15}
                  format="YYYY-MM-DD HH:mm"
                  placeholder="Fecha del gasto"
                  className={styles.full}
                />
              </Form.Item>

              <Form.Item name="descripcion" label="Descripción">
                <Input.TextArea placeholder="Descripción (opcional)" showCount />
              </Form.Item>

              <div className={styles.formActions}>
                {editingId && (
                  <Button htmlType="button" onClick={resetForm}>
                    Cancelar edición
                  </Button>
                )}
                <Button
                  htmlType="submit"
                  type="primary"
                  loading={guardando}
                  disabled={guardando}
                >
                  {editingId ? "Guardar cambios" : "Registrar gasto"}
                </Button>
              </div>
            </Form>
          </>
        )}
      </Modal>
    </div>
  );
}
