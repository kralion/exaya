import {
  createFileRoute,
  Link,
  Navigate,
  useNavigate,
} from "@tanstack/react-router";
import { Button, Card, Form, Input, message, Typography } from "antd";
import { Lock, User } from "lucide-react";
import { useState } from "react";

import loginBus from "@/assets/images/login-bus.jpg";
import { useSupabaseBrowser } from "@/contexts/SupabaseAuthContext";
import { useSession } from "@/hooks/use-session";
import { usernameToAuthEmail } from "@/shared/auth/auth-email";
import { api } from "@/utils/api";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const supabase = useSupabaseBrowser();
  const utils = api.useUtils();
  const { status } = useSession();
  const [loading, setLoading] = useState(false);

  if (status === "loading") {
    return null;
  }
  if (status === "authenticated") {
    return <Navigate to="/dashboard" />;
  }

  const onFinish = async (values: { username: string; password: string }) => {
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: usernameToAuthEmail(values.username),
      password: values.password,
    });
    setLoading(false);
    if (error) {
      void message.error(error.message);
      return;
    }
    await utils.auth.session.invalidate();
    await navigate({ to: "/dashboard" });
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center gap-6 p-6">
      {/* Foto de Matthew Jesús, Pexels License */}
      <img
        src={loginBus}
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
      />
      <Card className="relative w-full max-w-sm">
        <div className="mb-6 text-center">
          <Typography.Title
            level={2}
            className="!mb-1 font-['Black_Ops_One',sans-serif]"
          >
            Exaya
          </Typography.Title>
          <Typography.Text type="secondary">
            Ingresa para gestionar tu operación
          </Typography.Text>
        </div>
        <Form
          layout="vertical"
          size="large"
          onFinish={onFinish}
          requiredMark={false}
        >
          <Form.Item
            label="Usuario"
            name="username"
            rules={[{ required: true, message: "Ingresa tu usuario" }]}
          >
            <Input
              prefix={<User size={16} />}
              placeholder="Tu usuario"
              autoComplete="username"
            />
          </Form.Item>
          <Form.Item
            label="Contraseña"
            name="password"
            rules={[{ required: true, message: "Ingresa tu contraseña" }]}
          >
            <Input.Password
              prefix={<Lock size={16} />}
              placeholder="Tu contraseña"
              autoComplete="current-password"
            />
          </Form.Item>
          <Form.Item className="!mb-4">
            <Button type="primary" htmlType="submit" loading={loading} block>
              Entrar
            </Button>
          </Form.Item>
        </Form>
        <Typography.Paragraph className="!mb-0 text-center">
          ¿Aún no tienes cuenta? <Link to="/registro">Crear una cuenta</Link>
        </Typography.Paragraph>
      </Card>
    </div>
  );
}
