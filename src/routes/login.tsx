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
  Typography,
  theme,
} from "antd";

import { useState, useEffect } from "react";

import { useSupabaseBrowser } from "@/stores/supabase-store";
import { useMessageStore } from "@/stores/message-store";
import { refreshAuth } from "@/auth/auth-lifecycle";
import { useAuth } from "@/hooks/use-auth";
import styles from "@/styles/auth.module.css";

/** Foto de Pexels (licencia libre). */
const loginImage =
  "https://images.pexels.com/photos/1426516/pexels-photo-1426516.jpeg?auto=compress&cs=tinysrgb&w=1200";

const slogans = [
  "Gestiona tus rutas, asigna conductores y controla a tus pasajeros en tiempo real.",
  "Optimiza cada viaje: programa rutas, conductores y pasajeros desde un solo lugar.",
  "Lleva el control total de tu flota de transporte y sus pasajeros.",
  "Coordina conductores y rutas eficientemente para un servicio de calidad.",
  "Administra tu empresa de transporte de pasajeros con precisión y facilidad.",
];

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const supabase = useSupabaseBrowser();
  const { status } = useAuth();
  const { token } = theme.useToken();
  const openMessage = useMessageStore((state) => state.openMessage);
  const [loading, setLoading] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const handleDemo = async () => {
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: "exaya@mail.com",
      password: "exaya123",
    });

    if (error) {
      setLoading(false);
      openMessage({ type: "error", content: error.message });
      return;
    }

    const result = await refreshAuth();

    if (!result.ok) {
      if (result.reason === "stale") {
        setLoading(false);
        return;
      }
      await supabase.auth.signOut();
      setLoading(false);
      openMessage({
        type: "error",
        content:
          result.reason === "denied"
            ? "Tu cuenta no tiene acceso habilitado. Contacta con un administrador."
            : "No se pudo iniciar sesión. Inténtalo de nuevo.",
      });
      return;
    }

    await navigate({ to: "/" });
  };

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const randomSlogan =
    slogans[Math.floor(Math.random() * slogans.length)];

  const onFinish = async (values: { email: string; password: string }) => {
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: values.email.trim(),
      password: values.password,
    });

    if (error) {
      setLoading(false);
      openMessage({ type: "error", content: error.message });
      return;
    }

    // Load the application profile (RPC) before leaving the page, so "/" never
    // renders the shell without a user.
    const result = await refreshAuth();

    if (!result.ok) {
      if (result.reason === "stale") {
        setLoading(false);
        return;
      }
      // A Supabase account without a linked Usuario row has no application
      // access; sign it back out instead of bouncing between "/" and "/login".
      await supabase.auth.signOut();
      setLoading(false);
      openMessage({
        type: "error",
        content:
          result.reason === "denied"
            ? "Tu cuenta no tiene acceso habilitado. Contacta con un administrador."
            : "No se pudo iniciar sesión. Inténtalo de nuevo.",
      });
      return;
    }

    await navigate({ to: "/" });
  };

  if (status === "authenticated") {
    return <Navigate to="/" replace />;
  }

  return (
    <Row style={{ minHeight: "100vh" }} gutter={[0, 0]}>
      {!isMobile && (
        <Col xs={0} md={12} style={{ display: "flex" }}>
          <img src={loginImage} alt="" className={styles.heroImage} />
        </Col>
      )}

      <Col xs={24} md={12} style={{ display: "flex" }}>
        <Flex
          vertical
          align="center"
          justify="center"
          style={{
            flex: 1,
            padding: 16,
            backgroundColor: token.colorBgContainer,
          }}
        >
          <div className={styles.header}>
            <img
              src="https://cdn-icons-png.flaticon.com/128/10351/10351661.png"
              width={80}
              height={80}
              alt="logo"
              className={styles.logo}
            />
            <Typography.Title level={2} className={styles.brandTitle}>
              Exaya
            </Typography.Title>
            <Typography.Text type="secondary" className={styles.slogan}>
              "{randomSlogan}"
            </Typography.Text>
          </div>
          <Form
            layout="vertical"
            onFinish={onFinish}
            requiredMark={false}
            className={styles.formWide}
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
                <div className={styles.forgotLink}>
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
            <Form.Item>
              <Button type="primary" htmlType="submit" loading={loading} block>
                Ingresar
              </Button>
              <Button
                onClick={handleDemo}
                loading={loading}
                block
                style={{ marginTop: 8 }}
              >
                Ingresar como invitado
              </Button>
            </Form.Item>
          </Form>
          <Typography.Paragraph className={styles.centeredNoMargin}>
            ¿No tienes cuenta?{" "}
            <Link to="/registro">Crear cuenta</Link>
          </Typography.Paragraph>
        </Flex>
      </Col>
    </Row>
  );
}
