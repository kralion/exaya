import type { z } from "zod";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { conductorSchema } from "@/schemas";
import { useMessageStore } from "@/stores/message-store";
import { useValidarDni } from "@/shared/api/clientes/queries";
import { asAppError } from "@/lib/supabase/errors";
import {
  useConductor,
  useCreateConductor,
  useUpdateConductor,
} from "@/shared/api/bus-conductor/queries";
import {
  Button,
  Form,
  Input,
  Modal,
  Radio,
  Select,
  Space,
  Typography,
  Upload,
  theme,
} from "antd";
import type { UploadProps } from "antd";
import { useEffect, useState } from "react";
import { uploadFileToCloudinary } from "@/utils/cloudinary";
import { PhoneOutlined } from "@ant-design/icons";
import styles from "./bus-conductor.module.css";

const { Title, Text } = Typography;
type Props = {
  conductorIdToEdit: number | undefined;
  isModalOpen: boolean;
  setIsModalOpen: (value: boolean) => void;
};
export function ConductorForm({
  conductorIdToEdit,
  setIsModalOpen,
  isModalOpen,
}: Props) {
  const [source, setSource] = useState<string>();
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const openMessage = useMessageStore((state) => state.openMessage);
  const handleCancel = () => {
    form.resetFields();
    setIsModalOpen(false);
    setConductorDNI("");
    setSource(undefined);
  };
  const [form] = Form.useForm();
  const { token } = theme.useToken();
  const [conductorDNI, setConductorDNI] = useState("");
  const createConductorMutation = useCreateConductor();
  const updateConductorMutation = useUpdateConductor();
  const { data: conductorSingle } = useConductor(conductorIdToEdit ?? 0, {
    enabled: isModalOpen && !!conductorIdToEdit,
  });
  const { data: reniecResponse, error: errorValidacionDNI } = useValidarDni(
    conductorDNI ?? "",
    { enabled: conductorDNI?.length === 8 }
  );
  function handleUpdateConductor(values: z.infer<typeof conductorSchema>) {
    if (!reniecResponse?.data) {
      return openMessage({
        content: "Verique el DNI del conductor",
        duration: 3,
        type: "error",
      });
    }
    const apellidosConductor = `${reniecResponse.data.apellidoPaterno} ${reniecResponse.data.apellidoMaterno}`;

    updateConductorMutation.mutate(
      {
        ...values,
        foto: source,
        id: conductorIdToEdit!,
        nombres: reniecResponse.data.nombres,
        apellidos: apellidosConductor,
      },
      {
        onSuccess: (response: { message: string }) => {
          openMessage({
            content: response.message,
            duration: 3,
            type: "success",
          });
          form.resetFields();
          setConductorDNI("");
          setSource(undefined);
          setIsModalOpen(false);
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
  }

  function handleCreateConductor(values: z.infer<typeof conductorSchema>) {
    if (!reniecResponse?.data) {
      return openMessage({
        content: "Verique el DNI del conductor",
        duration: 3,
        type: "error",
      });
    }
    const apellidosConductor = `${reniecResponse?.data?.apellidoPaterno} ${reniecResponse?.data?.apellidoMaterno}`;

    createConductorMutation.mutate(
      {
        ...values,
        foto: source,
        nombres: reniecResponse.data.nombres,
        apellidos: apellidosConductor,
      },
      {
        onSuccess: (response: { message: string }) => {
          openMessage({
            content: response.message,
            duration: 3,
            type: "success",
          });

          form.resetFields();
          setConductorDNI("");
          setSource(undefined);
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
  }

  function onFinish(values: z.infer<typeof conductorSchema>) {
    if (conductorIdToEdit) {
      handleUpdateConductor(values);
    } else {
      handleCreateConductor(values);
    }
  }

  useEffect(() => {
    if (conductorSingle && conductorIdToEdit) {
      form.setFieldsValue({
        conductor_dni: conductorSingle?.response?.conductor_dni,
        telefono: conductorSingle?.response?.telefono,
        numero_licencia: conductorSingle?.response?.numero_licencia,
        clase_licencia: conductorSingle?.response?.clase_licencia,
        nivel: conductorSingle?.response?.clase_licencia,
        disponibilidad: conductorSingle?.response?.disponibilidad,
      });
      setSource(conductorSingle.response?.foto ?? undefined);
    }
  }, [form, conductorIdToEdit, conductorSingle]);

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
      centered
      title={
        <Space direction="vertical" size={0} className={styles.titleSpace}>
          <Title level={3}>
            {conductorIdToEdit ? "Editar Conductor" : "Agregar Conductor"}
          </Title>
          <Text type="secondary">
            Rellene los campos para registrar un conductor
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
        name="register-driver"
        onFinish={onFinish}
        scrollToFirstError
        className={styles.grid}
      >
        <Form.Item
          name="conductor_dni"
          label="DNI"
          tooltip="DNI del conductor, esta información es validada con la RENIEC "
          rules={[
            { required: true },
            { min: 8, message: "El DNI debe tener 8 dígitos" },
            { max: 8, message: "El DNI debe tener 8 dígitos" },
            {
              pattern: /^[0-9]+(\.[0-9]+)?$/,
              message: "Solo valores numéricos",
            },
          ]}
          validateStatus={
            errorValidacionDNI
              ? "error"
              : reniecResponse
              ? "success"
              : "validating"
          }
          help={
            <Text>
              {reniecResponse?.data?.nombres}{" "}
              {reniecResponse?.data?.apellidoPaterno}{" "}
              {reniecResponse?.data?.apellidoMaterno}
            </Text>
          }
        >
          <Input
            onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
              const dni = event.target.value;
              setConductorDNI(dni);
            }}
            type="number"
            maxLength={8}
            value={conductorDNI}
          />
        </Form.Item>

        <Form.Item
          name="telefono"
          label="N° Celular"
          rules={[{ required: true, message: "Requerido" }]}
        >
          <Input
            type="number"
            maxLength={9}
            placeholder="987654321"
            addonBefore={<PhoneOutlined aria-label="N° celular" />}
          />
        </Form.Item>
        <Form.Item
          name="numero_licencia"
          label="Numero Licencia"
          rules={[
            {
              required: true,
              message: "Requerido",
              whitespace: true,
            },
          ]}
        >
          <Input placeholder="LC15ASF45" />
        </Form.Item>

        <Form.Item
          name="clase_licencia"
          label="Clase Licencia"
          rules={[
            {
              required: true,
              message: "Selecciona",
            },
          ]}
        >
          <Select placeholder="A II-B">
            <Select.Option value="AII-A">AII-A</Select.Option>
            <Select.Option value="AII-B">AII-B</Select.Option>
            <Select.Option value="AIII-B">AIII-B</Select.Option>
            <Select.Option value="AIII-C">AIII-C</Select.Option>
          </Select>
        </Form.Item>

        <Form.Item label="Foto del Conductor">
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
                className={styles.photo}
                style={{ borderColor: token.colorBorder }}
              />
            ) : null}
          </div>
        </Form.Item>

        <Form.Item
          name="disponibilidad"
          label="Disponibilidad"
          tooltip="Esta opción permite habilitar o deshabilitar al conductor"
          rules={[{ required: true, message: "Disponibilidad del conductor" }]}
        >
          <Radio.Group>
            <Radio value={true}>Sí</Radio>
            <Radio value={false}>No</Radio>
          </Radio.Group>
        </Form.Item>
        <Space className={styles.gridFull}>
          <Button
            htmlType="submit"
            loading={
              createConductorMutation.isLoading ||
              updateConductorMutation.isLoading
            }
            type="primary"
          >
            {conductorIdToEdit ? "Guardar Cambios" : "Registrar"}
          </Button>
        </Space>
      </Form>
    </Modal>
  );
}
