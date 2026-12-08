import {
  createFileRoute,
  Link,
  Navigate,
  useNavigate,
} from "@tanstack/react-router";
import { Button, Form, Input, Select, Typography, theme } from "antd";
import { useState } from "react";

import { useSupabaseBrowser } from "@/stores/supabase-store";
import { useMessageStore } from "@/stores/message-store";
import { refreshAuth } from "@/auth/auth-lifecycle";
import { useAuth } from "@/hooks/use-auth";
import { useSignUp } from "@/shared/api/auth/queries";
import styles from "@/styles/auth.module.css";

export const Route = createFileRoute("/registro")({
  component: RegisterPage,
});

type RegisterValues = {
  empresaNombre: string;
  empresaSlug: string;
  sedeAgencia: string;
  sedeUbicacion: string;
  serieBoleto: string;
  serieFactura: string;
  email: string;
  password: string;
  confirmPassword: string;
  nombres: string;
  apellidos: string;
  usuarioDni: string;
  telefono: string;
};

const SERIES_BOLETO = ["B001", "B002", "B003", "B004"].map((serie) => ({
  value: serie,
  label: serie,
}));

const SERIES_FACTURA = ["F001", "F002", "F003", "F004"].map((serie) => ({
  value: serie,
  label: serie,
}));

function RegisterPage() {
  const navigate = useNavigate();
  const supabase = useSupabaseBrowser();
  const { status } = useAuth();
  const { token } = theme.useToken();
  const openMessage = useMessageStore((state) => state.openMessage);
  const signUp = useSignUp();
  const [loading, setLoading] = useState(false);

  const onFinish = async (values: RegisterValues) => {
    setLoading(true);
    try {
      await signUp.mutateAsync({
        empresaNombre: values.empresaNombre,
        empresaSlug: values.empresaSlug,
        sedeAgencia: values.sedeAgencia,
        sedeUbicacion: values.sedeUbicacion,
        serieBoleto: values.serieBoleto as "B001",
        serieFactura: values.serieFactura as "F001",
        email: values.email,
        password: values.password,
        nombres: values.nombres,
        apellidos: values.apellidos,
        usuarioDni: values.usuarioDni,
        telefono: values.telefono,
      });

      const { error } = await supabase.auth.signInWithPassword({
        email: values.email.trim(),
        password: values.password,
      });
      if (error) {
        openMessage({ type: "error", content: error.message });
        return;
      }

      await refreshAuth();
      await navigate({ to: "/" });
    } catch (error) {
      openMessage({
        type: "error",
        content:
          error instanceof Error ? error.message : "No se pudo crear la cuenta",
      });
    } finally {
      setLoading(false);
    }
  };

  if (status === "authenticated") {
    return <Navigate to="/" replace />;
  }

  return (
    <div
      className={styles.page}
      style={{ backgroundColor: token.colorBgContainer }}
    >
      <Typography.Title level={3}>Crear empresa</Typography.Title>
      <Typography.Paragraph type="secondary">
        Crea tu empresa y tu usuario administrador. Podrás agregar más sedes y
        usuarios después.
      </Typography.Paragraph>
      <Form<RegisterValues>
        className={styles.formNarrow}
        layout="vertical"
        onFinish={onFinish}
        requiredMark={false}
        initialValues={{
          serieBoleto: "B001",
          serieFactura: "F001",
        }}
      >
        <Form.Item
          label="Empresa"
          name="empresaNombre"
          rules={[
            { required: true, message: "Ingresa el nombre de tu empresa" },
          ]}
        >
          <Input autoComplete="organization" />
        </Form.Item>
        <Form.Item
          label="Identificador"
          name="empresaSlug"
          extra="Minúsculas, números y guiones. Es la identidad pública de tu empresa."
          normalize={(value: string) => value?.toLowerCase().trim()}
          rules={[
            { required: true, message: "Ingresa un identificador" },
            {
              pattern: /^[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$/,
              message: "Solo minúsculas, números y guiones (3 a 32)",
            },
          ]}
        >
          <Input autoComplete="off" />
        </Form.Item>
        <Form.Item
          label="Sede"
          name="sedeAgencia"
          rules={[{ required: true, message: "Ingresa el nombre de tu sede" }]}
        >
          <Input />
        </Form.Item>
        <Form.Item
          label="Ubicación de la sede"
          name="sedeUbicacion"
          rules={[{ required: true, message: "Ingresa la ubicación" }]}
        >
          <Input />
        </Form.Item>
        <Form.Item label="Serie de boleto" name="serieBoleto">
          <Select options={SERIES_BOLETO} />
        </Form.Item>
        <Form.Item label="Serie de factura" name="serieFactura">
          <Select options={SERIES_FACTURA} />
        </Form.Item>
        <Form.Item
          label="Correo"
          name="email"
          rules={[
            { required: true, message: "Ingresa tu correo" },
            { type: "email", message: "Correo inválido" },
          ]}
        >
          <Input type="email" autoComplete="email" />
        </Form.Item>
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
          label="DNI"
          name="usuarioDni"
          rules={[
            { required: true, message: "Ingresa tu DNI" },
            { pattern: /^\d{8}$/, message: "El DNI debe tener 8 dígitos" },
          ]}
        >
          <Input inputMode="numeric" maxLength={8} />
        </Form.Item>
        <Form.Item
          label="Teléfono"
          name="telefono"
          rules={[
            { required: true, message: "Ingresa tu teléfono" },
            {
              pattern: /^\d{9}$/,
              message: "El teléfono debe tener 9 dígitos",
            },
          ]}
        >
          <Input inputMode="numeric" maxLength={9} />
        </Form.Item>
        <Form.Item
          label="Contraseña"
          name="password"
          rules={[
            { required: true, message: "Ingresa una contraseña" },
            { min: 8, message: "Mínimo 8 caracteres" },
          ]}
        >
          <Input.Password autoComplete="new-password" />
        </Form.Item>
        <Form.Item
          label="Confirmar contraseña"
          name="confirmPassword"
          dependencies={["password"]}
          rules={[
            { required: true, message: "Confirma la contraseña" },
            ({ getFieldValue }) => ({
              validator(_, value: string) {
                if (!value || getFieldValue("password") === value) {
                  return Promise.resolve();
                }
                return Promise.reject(
                  new Error("Las contraseñas no coinciden")
                );
              },
            }),
          ]}
        >
          <Input.Password autoComplete="new-password" />
        </Form.Item>
        <Form.Item>
          <Button type="primary" htmlType="submit" loading={loading} block>
            Crear empresa
          </Button>
        </Form.Item>
        <div className={styles.centered}>
          <Link to="/login">Ya tengo cuenta</Link>
        </div>
      </Form>
    </div>
  );
}
