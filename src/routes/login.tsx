import {
  createFileRoute,
  Link,
  Navigate,
  useNavigate,
} from "@tanstack/react-router";
import {
  Button,
  Col,
  Flex,
  Form,
  Input,
  Row,
  message,
  Typography,
} from "antd";

import { useState } from "react";

import { useSupabaseBrowser } from "@/stores/supabase-store";
import { refreshAuth } from "@/auth/auth-lifecycle";
import { useAuth } from "@/hooks/use-auth";

/** Foto de Pexels (licencia libre). */
const loginImage =
  "https://images.pexels.com/photos/1426516/pexels-photo-1426516.jpeg?auto=compress&cs=tinysrgb&w=1200";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const supabase = useSupabaseBrowser();
  const { status } = useAuth();
  const [loading, setLoading] = useState(false);

  const onFinish = async (values: { email: string; password: string }) => {
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: values.email.trim(),
      password: values.password,
    });

    if (error) {
      setLoading(false);
      void message.error(error.message);
      return;
    }

    // Load the application profile (RPC) before leaving the page, so "/" never
    // renders the shell without a user.
    const result = await refreshAuth();

    if (!result.ok) {
      if (result.reason === "stale") return;
      // A Supabase account without a linked Usuario row has no application
      // access; sign it back out instead of bouncing between "/" and "/login".
      await supabase.auth.signOut();
      setLoading(false);
      void message.error(
        result.reason === "denied"
          ? "Tu cuenta no tiene acceso habilitado. Contacta con un administrador."
          : "No se pudo iniciar sesión. Inténtalo de nuevo."
      );
      return;
    }

    await navigate({ to: "/" });
  };

  if (status === "authenticated") {
    return <Navigate to="/" replace />;
  }

  return (
    <Row style={{ minHeight: "100vh" }}>
      <Col xs={0} md={12} style={{ display: "flex" }}>
        <img src={loginImage} alt="" className="h-full w-full object-cover" />
      </Col>

      <Col xs={24} md={12} style={{ display: "flex" }}>
        <Flex
          vertical
          align="center"
          justify="center"
          className="bg-white dark:bg-black"
          style={{ flex: 1, padding: 16 }}
        >
          <div className="mb-6 text-center">
              <Typography.Title
                level={2}
                className="font-['Black_Ops_One',sans-serif]"
              >
                Exaya
              </Typography.Title>
              <Typography.Text type="secondary">
                Ingresa para gestionar tu operación
              </Typography.Text>
            </div>
            <Form
              layout="vertical"
              onFinish={onFinish}
              requiredMark={false}
              className="w-full max-w-md"
            >
              <Form.Item
                label="Correo"
                name="email"
                rules={[
                  { required: true, message: "Ingresa tu correo" },
                  { type: "email", message: "Correo inválido" },
                ]}
              >
                <Input
                  placeholder="tu@correo.com"
                  type="email"
                  autoComplete="email"
                />
              </Form.Item>
              <Form.Item
                label="Contraseña"
                name="password"
                rules={[{ required: true, message: "Ingresa tu contraseña" }]}
                extra={
                  <div className="text-right">
                    <Link to="/recuperar-password">
                      ¿Olvidaste tu contraseña?
                    </Link>
                  </div>
                }
              >
                <Input.Password
                  placeholder="Tu contraseña"
                  autoComplete="current-password"
                />
              </Form.Item>
              <Form.Item >
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={loading}
                  block
                >
                  Ingresar
                </Button>
              </Form.Item>
            </Form>
            <Typography.Paragraph className="!mb-0 text-center">
              ¿No tienes cuenta?{" "}
              <Link to="/registro">Crear cuenta</Link>
            </Typography.Paragraph>
          
        </Flex>
      </Col>
    </Row>
  );
}
