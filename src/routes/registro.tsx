import {
  createFileRoute,
  Link,
  Navigate,
  useNavigate,
} from "@tanstack/react-router";
import { Button, Form, Input, message, Select, Typography } from "antd";
import { useState } from "react";

import { useSupabaseBrowser } from "@/contexts/SupabaseAuthContext";
import { useSession } from "@/hooks/use-session";
import { usernameToAuthEmail } from "@/shared/auth/auth-email";
import { api } from "@/utils/api";

export const Route = createFileRoute("/registro")({
  component: RegisterPage,
});

type RegisterValues = {
  inviteCode: string;
  username: string;
  password: string;
  confirmPassword: string;
  nombres: string;
  apellidos: string;
  usuarioDni: string;
  telefono: string;
  sedeId: string;
};

function RegisterPage() {
  const navigate = useNavigate();
  const supabase = useSupabaseBrowser();
  const utils = api.useUtils();
  const { status } = useSession();
  const sedes = api.sedes.getAllSedes.useQuery();
  const signUp = api.auth.signUp.useMutation();
  const [loading, setLoading] = useState(false);

  if (status === "loading") {
    return null;
  }
  if (status === "authenticated") {
    return <Navigate to="/dashboard" />;
  }

  const onFinish = async (values: RegisterValues) => {
    setLoading(true);
    try {
      await signUp.mutateAsync({
        inviteCode: values.inviteCode,
        username: values.username,
        password: values.password,
        nombres: values.nombres,
        apellidos: values.apellidos,
        usuarioDni: values.usuarioDni,
        telefono: values.telefono,
        sedeId: values.sedeId,
      });

      const { error } = await supabase.auth.signInWithPassword({
        email: usernameToAuthEmail(values.username),
        password: values.password,
      });
      if (error) {
        void message.error(error.message);
        return;
      }

      await utils.auth.session.invalidate();
      await navigate({ to: "/dashboard" });
    } catch (error) {
      void message.error(
        error instanceof Error ? error.message : "No se pudo crear la cuenta"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-6">
      <Typography.Title level={3}>Crear cuenta</Typography.Title>
      <Form<RegisterValues>
        className="w-full max-w-sm"
        layout="vertical"
        onFinish={onFinish}
        requiredMark={false}
      >
        <Form.Item
          label="Código de invitación"
          name="inviteCode"
          rules={[
            { required: true, message: "Ingresa el código de invitación" },
          ]}
        >
          <Input autoComplete="off" />
        </Form.Item>
        <Form.Item
          label="Usuario"
          name="username"
          rules={[
            { required: true, message: "Ingresa un usuario" },
            { min: 3, message: "Mínimo 3 caracteres" },
            {
              pattern: /^[a-zA-Z0-9._-]+$/,
              message: "Solo letras, números, punto, guion y guion bajo",
            },
          ]}
        >
          <Input autoComplete="username" />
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
          label="Sede"
          name="sedeId"
          rules={[{ required: true, message: "Selecciona una sede" }]}
        >
          <Select
            loading={sedes.isLoading}
            options={(sedes.data ?? []).map((sede) => ({
              value: sede.id,
              label: `${sede.agencia} - ${sede.agenciaUbicacion}`,
            }))}
          />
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
            Crear cuenta
          </Button>
        </Form.Item>
        <div className="text-center">
          <Link to="/login">Ya tengo cuenta</Link>
        </div>
      </Form>
    </div>
  );
}
