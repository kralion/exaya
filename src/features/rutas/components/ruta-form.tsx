import { useMessageStore } from "@/stores/message-store";
import { asAppError } from "@/lib/supabase/errors";
import {
  useCreateRuta,
  useUpdateRuta,
  useRuta,
} from "@/shared/api/rutas/queries";
import {
  Button,
  Form,
  Input,
  InputNumber,
  Modal,
  Space,
  Typography,
} from "antd";
import { useEffect } from "react";
import { z } from "zod";

const rutaFormSchema = z.object({
  ciudad_origen: z.string().min(1, "Ingresa la ciudad de origen"),
  ciudad_destino: z.string().min(1, "Ingresa la ciudad de destino"),
  terminal_origen: z.string().min(1, "Ingresa la terminal de origen"),
  terminal_destino: z.string().min(1, "Ingresa la terminal de destino"),
  duracion_estimada: z.number().positive("Duración debe ser mayor a 0"),
});

type Props = {
  rutaIdToEdit: number | undefined;
  isModalOpen: boolean;
  setIsModalOpen: (value: boolean) => void;
};
const { Title, Text } = Typography;

export function RutaForm({
  rutaIdToEdit,
  isModalOpen,
  setIsModalOpen,
}: Props) {
  const [form] = Form.useForm();
  const openMessage = useMessageStore((state) => state.openMessage);
  const { mutate: createRutaMutation, isLoading } = useCreateRuta();
  const { mutate: updateRutaMutation, isLoading: isLoadingUpdate } =
    useUpdateRuta();
  const { data: rutaSingle } = useRuta(rutaIdToEdit ?? 0, {
    enabled: isModalOpen && !!rutaIdToEdit,
  });

  const handleCancel = () => {
    setIsModalOpen(false);
    form.resetFields();
  };

  useEffect(() => {
    if (rutaSingle?.response && rutaIdToEdit) {
      form.setFieldsValue({
        ciudad_origen: rutaSingle.response.ciudad_origen,
        ciudad_destino: rutaSingle.response.ciudad_destino,
        terminal_origen: rutaSingle.response.terminal_origen,
        terminal_destino: rutaSingle.response.terminal_destino,
        duracion_estimada: rutaSingle.response.duracion_estimada,
      });
    }
  }, [rutaSingle, rutaIdToEdit, form]);

  function onFinish(values: z.infer<typeof rutaFormSchema>) {
    const payload = {
      ciudad_origen: values.ciudad_origen,
      ciudad_destino: values.ciudad_destino,
      terminal_origen: values.terminal_origen,
      terminal_destino: values.terminal_destino,
      duracion_estimada: values.duracion_estimada,
    };
    const callbacks = {
      onSuccess: (response: { message: string }) => {
        openMessage({
          content: response.message,
          type: "success",
          duration: 3,
        });
        handleCancel();
      },
      onError: (error: unknown) => {
        openMessage({
          content: asAppError(error).message,
          type: "error",
          duration: 3,
        });
      },
    };
    if (rutaIdToEdit) {
      updateRutaMutation({ ...payload, id: rutaIdToEdit }, callbacks);
    } else {
      createRutaMutation(payload, callbacks);
    }
  }

  return (
    <Modal
      width={400}
      centered
      title={
        <Space direction="vertical" size={0}>
          <Title level={3}>
            {rutaIdToEdit ? "Editar Ruta" : "Agregar Ruta"}
          </Title>
          <Text type="secondary">
            Rellene los campos para registrar una ruta
          </Text>
        </Space>
      }
      open={isModalOpen}
      onCancel={handleCancel}
      footer={null}
    >
      <Form
        form={form}
        layout="vertical"
        name="register-route"
        onFinish={onFinish}
        scrollToFirstError
      >
        <Form.Item
          name="ciudad_origen"
          label="Ciudad Origen"
          rules={[
            {
              required: true,
              message: "Ingresa la ciudad de origen",
              whitespace: true,
            },
          ]}
        >
          <Input placeholder="Lima" />
        </Form.Item>

        <Form.Item
          name="ciudad_destino"
          label="Ciudad Destino"
          rules={[
            {
              required: true,
              message: "Ingresa la ciudad de destino",
              whitespace: true,
            },
          ]}
        >
          <Input placeholder="Cusco" />
        </Form.Item>

        <Form.Item
          name="terminal_origen"
          label="Terminal Origen"
          rules={[
            {
              required: true,
              message: "Ingresa la terminal de origen",
              whitespace: true,
            },
          ]}
        >
          <Input placeholder="Javier Prado" />
        </Form.Item>

        <Form.Item
          name="terminal_destino"
          label="Terminal Destino"
          rules={[
            {
              required: true,
              message: "Ingresa la terminal de destino",
              whitespace: true,
            },
          ]}
        >
          <Input placeholder="Terminal Terrestre" />
        </Form.Item>

        <Form.Item
          name="duracion_estimada"
          label="Duración Estimada (min)"
          rules={[
            {
              required: true,
              message: "Ingresa la duración estimada",
            },
          ]}
        >
          <InputNumber placeholder="450" />
        </Form.Item>

        <div style={{ marginTop: 16, display: "flex", justifyContent: "flex-end" }}>
          <Button
            loading={isLoading || isLoadingUpdate}
            htmlType="submit"
            type="primary"
          >
            {rutaIdToEdit ? "Guardar Cambios" : "Registrar"}
          </Button>
        </div>
      </Form>
    </Modal>
  );
}
