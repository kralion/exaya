import { asAppError } from "@/lib/supabase/errors";
import { useMessageStore } from "@/stores/message-store";
import { useCambiarPassword } from "@/shared/api/perfil/queries";
import { Button, Form, Input, Typography } from "antd";
import styles from "./cambiar-password-form.module.css";

const { Text } = Typography;

interface CambiarPasswordValues {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export function CambiarPasswordForm() {
  const [form] = Form.useForm<CambiarPasswordValues>();
  const openMessage = useMessageStore((state) => state.openMessage);

  const cambiarPassword = useCambiarPassword({
    onSuccess: (response) => {
      openMessage({ content: response.message, type: "success", duration: 3 });
      form.resetFields();
    },
    onError: (error: unknown) => {
      openMessage({
        content: asAppError(error).message,
        type: "error",
        duration: 3,
      });
    },
  });

  return (
    <Form<CambiarPasswordValues>
      form={form}
      layout="vertical"
      requiredMark={false}
      onFinish={(values) =>
        cambiarPassword.mutate({
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
        })
      }
    >
      <Text type="secondary" className={styles.hint}>
        Usa al menos 8 caracteres. Después del cambio tu sesión sigue activa.
      </Text>
      <Form.Item
        label="Contraseña actual"
        name="currentPassword"
        rules={[{ required: true, message: "Ingresa tu contraseña actual" }]}
      >
        <Input.Password autoComplete="current-password" />
      </Form.Item>
      <Form.Item
        label="Nueva contraseña"
        name="newPassword"
        rules={[
          { required: true, message: "Ingresa la nueva contraseña" },
          { min: 8, message: "Mínimo 8 caracteres" },
          { max: 72, message: "Máximo 72 caracteres" },
        ]}
      >
        <Input.Password autoComplete="new-password" />
      </Form.Item>
      <Form.Item
        label="Confirmar contraseña"
        name="confirmPassword"
        dependencies={["newPassword"]}
        rules={[
          { required: true, message: "Confirma la nueva contraseña" },
          ({ getFieldValue }) => ({
            validator(_, value: string) {
              if (!value || getFieldValue("newPassword") === value) {
                return Promise.resolve();
              }
              return Promise.reject(new Error("Las contraseñas no coinciden"));
            },
          }),
        ]}
      >
        <Input.Password autoComplete="new-password" />
      </Form.Item>
      <Form.Item style={{ marginBottom: 0 }}>
        <Button
          type="primary"
          htmlType="submit"
          loading={cambiarPassword.isLoading}
          block
        >
          Actualizar contraseña
        </Button>
      </Form.Item>
    </Form>
  );
}
