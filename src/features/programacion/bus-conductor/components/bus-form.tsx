import { useMessageStore } from "@/stores/message-store";
import { api, type AppTRPCClientError, type RouterOutputs } from "@/utils/api";
import { Form, Input, Modal, Space, Typography, Upload, Button } from "antd";
import type { UploadProps } from "antd";
import { useEffect, useState } from "react";
import { uploadFileToCloudinary } from "@/utils/cloudinary";
import { CreditCard } from "lucide-react";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { busSchema } from "@/schemas";
import type { z } from "zod";

type Props = {
  busIdToEdit: string;
  isModalOpen: boolean;
  setIsModalOpen: (value: boolean) => void;
};
const { Title, Text } = Typography;

export function BusForm({ busIdToEdit, isModalOpen, setIsModalOpen }: Props) {
  const [form] = Form.useForm();
  const openMessage = useMessageStore((state) => state.openMessage);
  const utils = api.useUtils();
  const [source, setSource] = useState<string>();
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const { mutate: createBusMutation, isLoading } =
    api.buses.createBus.useMutation();
  const { mutate: updateBusMutation, isLoading: isLoadingUpdate } =
    api.buses.updateBus.useMutation();
  const { data: busSingle } = api.buses.getBusById.useQuery(
    { id: busIdToEdit },
    { enabled: isModalOpen && !!busIdToEdit }
  );

  const handleCancel = () => {
    setIsModalOpen(false);
    form.resetFields();
    setSource(undefined);
  };

  useEffect(() => {
    if (busSingle?.response && busIdToEdit) {
      form.setFieldsValue({
        asientos: busSingle.response.asientos,
        placa: busSingle.response.placa,
        modelo: busSingle.response.modelo,
      });
      setSource(busSingle.response.foto);
    }
  }, [busSingle, busIdToEdit, form]);

  function onFinish(values: z.infer<typeof busSchema>) {
    const payload = {
      ...values,
      asientos: Number(values.asientos),
      foto: source,
    };
    const callbacks = {
      // eslint-disable-next-line @typescript-eslint/no-misused-promises
      onSuccess: async (response: { message: string }) => {
        openMessage({
          content: response.message,
          type: "success",
          duration: 3,
        });
        handleCancel();
        await utils.buses.getAllBuses.invalidate();
      },
      onError: (error: AppTRPCClientError) => {
        openMessage({
          content: error.message,
          type: "error",
          duration: 3,
        });
      },
    };
    if (busIdToEdit) {
      updateBusMutation({ ...payload, id: busIdToEdit }, callbacks);
    } else {
      createBusMutation(payload, callbacks);
    }
  }

  const handleBeforeUpload: UploadProps["beforeUpload"] = async (file) => {
    try {
      setUploadingPhoto(true);
      const url = await uploadFileToCloudinary(file);
      setSource(url);
    } catch (error) {
      console.error(error);
      openMessage({
        content:
          error instanceof Error ? error.message : "Error al subir la imagen",
        type: "error",
        duration: 3,
      });
    } finally {
      setUploadingPhoto(false);
    }
    return false;
  };

  return (
    <Modal
      width={350}
      centered
      title={
        <Space direction="vertical" size={0} className="mb-7">
          <Title level={3}>{busIdToEdit ? "Editar Bus" : "Agregar Bus"}</Title>
          <Text type="secondary">
            Rellene los campos para registrar un bus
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
        name="register"
        onFinish={onFinish}
        scrollToFirstError
      >
        <Form.Item
          name="asientos"
          label="N° de Asientos"
          rules={[
            {
              required: true,
              message: "Ingresa la cantidad de asientos",
            },
            {
              pattern: /^[0-9]+(\.[0-9]+)?$/,
              message: "Solo valores numéricos",
            },
          ]}
        >
          <Input type="number" placeholder="45" maxLength={2} />
        </Form.Item>

        <Form.Item
          name="placa"
          label="Placa de Rodaje"
          rules={[
            {
              required: true,
              message: "Ingresa la placa del bus",
              whitespace: true,
            },
          ]}
        >
          <Input
            addonBefore={<CreditCard aria-label="Placa" />}
            placeholder="LXC-48C"
          />
        </Form.Item>
        <Form.Item
          name="modelo"
          label="Modelo"
          rules={[
            {
              message: "Ingresa el modelo del bus",
              whitespace: true,
            },
          ]}
        >
          <Input placeholder="Scania Turismo Grant" />
        </Form.Item>
        <Form.Item label="Foto del Bus">
          <div>
            <Upload
              accept="image/*"
              showUploadList={false}
              beforeUpload={handleBeforeUpload}
            >
              <Button disabled={source !== undefined} loading={uploadingPhoto}>
                Cargar Imagen
              </Button>
            </Upload>
            {source ? (
              <img
                width={100}
                height={100}
                src={source}
                alt="Imagen"
                className="border-rounded mt-2 rounded-lg border border-dashed"
              />
            ) : null}
          </div>
        </Form.Item>
        <div className="mt-10 flex justify-end">
          <Button
            loading={isLoading || isLoadingUpdate}
            htmlType="submit"
            type="primary"
          >
            {busIdToEdit ? "Guardar Cambios" : "Registrar"}
          </Button>
        </div>
      </Form>
    </Modal>
  );
}
