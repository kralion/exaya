import { asAppError } from "@/lib/supabase/errors";
import { useQueryClient } from "@tanstack/react-query";
import { qk } from "@/lib/supabase/keys";
import { useUsuario } from "@/shared/api/usuarios/queries";
import {
  useCreateUsuario,
  useDisableUsuario,
  useUpdateUsuario,
  type UsuarioMutationResult,
} from "@/shared/api/usuarios/queries";
import { useValidarDni } from "@/shared/api/clientes/queries";

import { useMessageStore } from "@/stores/message-store";
import { useSedes } from "@/shared/api/sedes/queries";
import type { Sede } from "@/shared/api/sedes/types";
import {
  Button,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Switch,
  Typography,
  Upload,
} from "antd";
import type { CascaderProps } from "antd/lib/cascader";
import type { UploadProps } from "antd";
import { useEffect, useState } from "react";
import { uploadFileToCloudinary } from "@/utils/cloudinary";
import { Phone, FileText } from "lucide-react";
import type { z } from "zod";

// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { usuarioSchema } from "@/schemas";

type Props = {
  usuarioIdToEdit: string;
  isModalOpen: boolean;
  setIsModalOpen: (value: boolean) => void;
};
const { Title, Text } = Typography;

interface RolNodeType {
  value: "ADMIN" | "GUEST" | "USER";
  label: string;
  children?: RolNodeType[];
}

const rolesSistema: CascaderProps["options"] = [
  {
    value: "ADMIN",
    label: "Administrador",
  },
  {
    value: "GUEST",
    label: "Invitado",
  },
  {
    value: "USER",
    label: "Usuario",
  },
];

type SedeRow = Sede;

const formItemLayout = {
  labelCol: {
    xs: { span: 24 },
    sm: { span: 30 },
  },
  wrapperCol: {
    xs: { span: 30 },
    sm: { span: 30 },
  },
};

export function UsuarioForm({
  usuarioIdToEdit,
  setIsModalOpen,
  isModalOpen,
}: Props) {
  const openMessage = useMessageStore((state) => state.openMessage);
  const [usuarioDni, setUsuarioDni] = useState("");
  const [source, setSource] = useState<string>();
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [form] = Form.useForm();
  const { data: reniecResponse, error: errorValidacionDNI } = useValidarDni(
    (form.getFieldValue("usuarioDni") as string) ?? "",
    { enabled: usuarioDni?.length === 8 }
  );
  const queryClient = useQueryClient();
  const createUsuarioMutation = useCreateUsuario();
  const usuarioDisableMutation = useDisableUsuario();

  const updateUserMutation = useUpdateUsuario();
  const { data: sedes, isLoading: isLoadingSedes } = useSedes({
    enabled: isModalOpen,
  });
  const { data: usuarioSingle, refetch } = useUsuario(usuarioIdToEdit, {
    enabled: isModalOpen && !!usuarioIdToEdit,
  });

  const handleCancel = () => {
    setIsModalOpen(false);
    setSource(undefined);
    setUsuarioDni("");
    form.resetFields();
  };

  const handleDisableUser = (id: string) => {
    usuarioDisableMutation.mutate(
      { id },

      {
        onSuccess: (response: UsuarioMutationResult) => {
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

  function handleUpdateUser(values: z.infer<typeof usuarioSchema>) {
    if (!usuarioSingle?.response) return;

    updateUserMutation.mutate(
      {
        ...usuarioSingle.response,
        ...values,
        password: values.password || "",
        foto: source ?? usuarioSingle.response.foto,
        id: usuarioSingle.response.id,
      },
      {
        // eslint-disable-next-line @typescript-eslint/no-misused-promises
        onSuccess: async (
          response: UsuarioMutationResult
        ) => {
          openMessage({
            content: response.message,
            duration: 3,
            type: "success",
          });
          handleCancel();
          await queryClient.invalidateQueries({ queryKey: qk.usuarios.all });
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

  function handleCreateUser(values: z.infer<typeof usuarioSchema>) {
    if (reniecResponse?.data === undefined) {
      return openMessage({
        content: "El DNI no existe en la base de datos de la RENIEC",
        duration: 3,
        type: "error",
      });
    }

    if (!values.password) {
      return openMessage({
        content: "La contraseña es obligatoria para crear un usuario",
        duration: 3,
        type: "error",
      });
    }

    const apellidosConductor = `${reniecResponse.data.apellidoPaterno} ${reniecResponse.data.apellidoMaterno}`;
    createUsuarioMutation.mutate(
      {
        ...values,
        password: values.password,
        foto: source,
        nombres: reniecResponse.data.nombres,
        apellidos: apellidosConductor,
      },

      {
        // eslint-disable-next-line @typescript-eslint/no-misused-promises
        onSuccess: async (
          response: UsuarioMutationResult
        ) => {
          openMessage({
            content: response.message,
            duration: 3,
            type: "success",
          });
          handleCancel();
          await queryClient.invalidateQueries({ queryKey: qk.usuarios.all });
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

  function onFinish(values: z.infer<typeof usuarioSchema>) {
    if (usuarioIdToEdit) {
      handleUpdateUser(values);
    } else {
      handleCreateUser(values);
    }
  }

  useEffect(() => {
    if (usuarioSingle?.response && usuarioIdToEdit) {
      form.setFieldsValue({
        usuarioDni: usuarioSingle.response.usuarioDni,
        telefono: usuarioSingle.response.telefono,
        email: usuarioSingle.response.email,
        isDeleted: usuarioSingle.response.isDeleted,
        rol: usuarioSingle.response.rol,
        sedeId: usuarioSingle.response.sedeId,
        nombres: usuarioSingle.response.nombres,
        apellidos: usuarioSingle.response.apellidos,
      });
      setSource(usuarioSingle.response.foto);
      setUsuarioDni(usuarioSingle.response.usuarioDni);
    }
  }, [usuarioSingle, usuarioIdToEdit, form]);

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
        <Space direction="vertical" size={0} className="mb-7">
          <Title level={3}>
            {usuarioIdToEdit ? "Editar Usuario" : "Agregar Usuario"}
          </Title>
          <Text type="secondary">
            Formulario con la informacion del Usuario
          </Text>
        </Space>
      }
      open={isModalOpen}
      onOk={handleCancel}
      onCancel={handleCancel}
      footer={null}
    >
        <Form
          {...formItemLayout}
          form={form}
          layout="vertical"
          name="register"
          onFinish={onFinish}
          scrollToFirstError
          className="grid grid-flow-row grid-cols-2 gap-x-3.5 "
        >
          <Form.Item
            name="usuarioDni"
            label="DNI"
            rules={[
              {
                required: true,
                message: "Ingresa el DNI del conductor",
                whitespace: true,
              },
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
              type="number"
              maxLength={8}
              addonBefore={<FileText />}
              placeholder="12345678"
              onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
                const dni = event.target.value;
                setUsuarioDni(dni);
              }}
              value={usuarioDni}
            />
          </Form.Item>

          <Form.Item
            name="telefono"
            label="N° Celular"
            rules={[
              { required: true, message: "Ingresa el N° Celular" },
              {
                pattern: /^[0-9]+(\.[0-9]+)?$/,
                message: "Solo valores numéricos",
              },
            ]}
          >
            <Input
              type="number"
              placeholder="987654321"
              maxLength={9}
              addonBefore={<Phone />}
              style={{ width: "100%" }}
            />
          </Form.Item>
          <Form.Item
            name="email"
            label="Correo"
            tooltip="Correo con el que el usuario inicia sesión"
            rules={[
              {
                required: true,
                message: "Requerido",
                whitespace: true,
              },
              { type: "email", message: "Correo inválido" },
            ]}
          >
            <Input
              placeholder="usuario@exaya.app"
              type="email"
              autoComplete="email"
            />
          </Form.Item>
          <Form.Item
            name="password"
            label="Contraseña"
            rules={[
              {
                required: !usuarioIdToEdit,
                message: "Requerido",
              },
              { min: 8, message: "Mínimo 8 caracteres" },
              { max: 72, message: "Máximo 72 caracteres" },
            ]}
          >
            <Input.Password
              placeholder={
                usuarioIdToEdit
                  ? "Dejar vacío para mantener la contraseña actual"
                  : "*********"
              }
              type="password"
            />
          </Form.Item>

          <Form.Item
            name="rol"
            label="Rol"
            rules={[
              {
                required: true,
                message: "Selecciona",
              },
            ]}
          >
            <Select placeholder="Administrador">
              {rolesSistema?.map((rol) => (
                <Select.Option key={rol.value} value={rol.value}>
                  {rol.label}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="sedeId"
            tooltip="Sede donde va a trabajar el usuario"
            label="Agencia"
            rules={[
              {
                required: true,
                message: "Selecciona",
              },
            ]}
          >
            <Select loading={isLoadingSedes} placeholder="Huancayo">
              {sedes?.map((sede: SedeRow) => (
                <Select.Option key={sede.id} value={sede.id}>
                  {sede.agencia}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="isDeleted" label="Deshabilitar Usuario">
            <Switch
              checkedChildren="Sí"
              unCheckedChildren="No"
              style={{ width: 80 }}
              onChange={(checked) => {
                form.setFieldValue("isDeleted", checked);
              }}
            />
          </Form.Item>
          <Form.Item label="Foto del Usuario">
            <div>
              <Upload
                accept="image/*"
                showUploadList={false}
                beforeUpload={handleBeforeUpload}
              >
                <Button icon={<Upload />} loading={uploadingPhoto}>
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

          <Space className="col-span-2 mt-10 flex  justify-end">
            {usuarioIdToEdit && (
              <Button danger onClick={() => handleDisableUser(usuarioIdToEdit)}>
                Deshabilitar
              </Button>
            )}

            <Button
              loading={
                createUsuarioMutation.isLoading || updateUserMutation.isLoading
              }
              htmlType="submit"
              type="primary"
            >
              {usuarioIdToEdit ? "Guardar" : "Registrar"}
            </Button>
          </Space>
        </Form>
      </Modal>
  );
}
