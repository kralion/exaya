import { asAppError } from "@/lib/supabase/errors";
import { useQueryClient } from "@tanstack/react-query";
import { qk } from "@/lib/supabase/keys";
import { useMiPerfil, useUpdateMiPerfil } from "@/shared/api/perfil/queries";

import { useMessageStore } from "@/stores/message-store";
import { api } from "@/utils/api";
import { uploadFileToCloudinary } from "@/utils/cloudinary";
import {
  Avatar,
  Button,
  Descriptions,
  Flex,
  Form,
  Input,
  Skeleton,
  Tag,
  Typography,
  Upload,
} from "antd";
import type { UploadProps } from "antd";
import { User } from "lucide-react";
import { useEffect, useState } from "react";

const { Text } = Typography;

interface PerfilValues {
  nombres: string;
  apellidos: string;
  telefono: string;
}

export function PerfilForm() {
  const [form] = Form.useForm<PerfilValues>();
  const openMessage = useMessageStore((state) => state.openMessage);
  const queryClient = useQueryClient();
  const perfil = useMiPerfil();
  const [foto, setFoto] = useState<string | undefined>(undefined);
  const [subiendoFoto, setSubiendoFoto] = useState(false);

  const actualizarPerfil = useUpdateMiPerfil({
    onSuccess: async (response) => {
      openMessage({ content: response.message, type: "success", duration: 3 });
      await queryClient.invalidateQueries({ queryKey: qk.perfil.all });
    },
    onError: (error: unknown) => {
      openMessage({ content: asAppError(error).message, type: "error", duration: 3 });
    },
  });

  const usuario = perfil.data?.response;

  useEffect(() => {
    if (!usuario) return;
    form.setFieldsValue({
      nombres: usuario.nombres,
      apellidos: usuario.apellidos,
      telefono: usuario.telefono,
    });
    setFoto(usuario.foto);
  }, [usuario, form]);

  const handleBeforeUpload: UploadProps["beforeUpload"] = async (file) => {
    try {
      setSubiendoFoto(true);
      const url = await uploadFileToCloudinary(file);
      setFoto(url);
    } catch (error) {
      openMessage({
        content:
          error instanceof Error ? error.message : "Error al subir la imagen",
        type: "error",
        duration: 3,
      });
    } finally {
      setSubiendoFoto(false);
    }
    return false;
  };

  if (perfil.isLoading) {
    return <Skeleton active avatar paragraph={{ rows: 5 }} />;
  }

  if (!usuario) {
    return <Text type="secondary">No se pudo cargar tu perfil.</Text>;
  }

  return (
    <Flex vertical gap={20}>
      <Flex align="center" gap={16}>
        <Upload
          accept="image/*"
          showUploadList={false}
          beforeUpload={handleBeforeUpload}
        >
          <Avatar size={72} src={foto} icon={<User size={28} />} />
        </Upload>
        <Flex vertical gap={4} align="flex-start">
          <Upload
            accept="image/*"
            showUploadList={false}
            beforeUpload={handleBeforeUpload}
          >
            <Button size="small" loading={subiendoFoto}>
              Cambiar foto
            </Button>
          </Upload>
          <Text type="secondary" className="text-xs">
            JPG o PNG, máximo 5 MB
          </Text>
        </Flex>
      </Flex>

      <Form<PerfilValues>
        form={form}
        layout="vertical"
        requiredMark={false}
        onFinish={(values) => actualizarPerfil.mutate({ ...values, foto })}
      >
        <Form.Item
          label="Nombres"
          name="nombres"
          rules={[{ required: true, message: "Ingresa tus nombres" }]}
        >
          <Input autoComplete="given-name" />
        </Form.Item>
        <Form.Item
          label="Apellidos"
          name="apellidos"
          rules={[{ required: true, message: "Ingresa tus apellidos" }]}
        >
          <Input autoComplete="family-name" />
        </Form.Item>
        <Form.Item
          label="Teléfono"
          name="telefono"
          rules={[
            { required: true, message: "Ingresa tu teléfono" },
            { pattern: /^\d{9}$/, message: "El teléfono debe tener 9 dígitos" },
          ]}
        >
          <Input inputMode="numeric" maxLength={9} />
        </Form.Item>
        <Form.Item className="mb-0">
          <Button
            type="primary"
            htmlType="submit"
            loading={actualizarPerfil.isLoading}
            block
          >
            Guardar cambios
          </Button>
        </Form.Item>
      </Form>

      <Descriptions
        size="small"
        column={1}
        bordered
        items={[
          { key: "email", label: "Correo", children: usuario.email },
          { key: "dni", label: "DNI", children: usuario.usuarioDni },
          {
            key: "sede",
            label: "Sede",
            children: `${usuario.sede.agencia} - ${usuario.sede.agenciaUbicacion}`,
          },
          {
            key: "rol",
            label: "Rol",
            children: <Tag>{usuario.rol}</Tag>,
          },
        ]}
      />
    </Flex>
  );
}
