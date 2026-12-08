import {
  createFileRoute,
  Link,
  Navigate,
  useNavigate,
} from "@tanstack/react-router";
import {
  Button,
  Card,
  Flex,
  Form,
  Input,
  Result,
  Typography,
} from "antd";
import { MailOutlined } from "@ant-design/icons";
import { useState } from "react";

import { useAuth } from "@/hooks/use-auth";
import { useSupabaseBrowser } from "@/stores/supabase-store";
import { useMessageStore } from "@/stores/message-store";
import styles from "@/styles/auth.module.css";

/**
 * Step 1 of the password recovery: asks for the email and lets Supabase send the
 * link. The response is always the same whether the address exists or not, so the
 * page cannot be used to enumerate accounts.
 */
export const Route = createFileRoute("/recuperar-password")({
  component: RecoverPasswordPage,
});

function RecoverPasswordPage() {
  const supabase = useSupabaseBrowser();
  const navigate = useNavigate();
  const { status } = useAuth();
  const openMessage = useMessageStore((state) => state.openMessage);
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const onFinish = async (values: { email: string }) => {
    const email = values.email.trim();
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      // Must be listed in Supabase → Authentication → URL Configuration.
      redirectTo: `${window.location.origin}/actualizar-password`,
    });
    setLoading(false);

    if (error) {
      openMessage({ type: "error", content: error.message });
      return;
    }

    setSentTo(email);
  };

  if (status === "authenticated") {
    return <Navigate to="/" replace />;
  }

  return (
    <Flex
      align="center"
      justify="center"
      style={{ minHeight: "100vh", padding: 24 }}
    >
      <Card style={{ width: "100%", maxWidth: 384 }}>
        {sentTo ? (
          <Result
            status="success"
            title="Revisa tu correo"
            subTitle={`Si ${sentTo} tiene una cuenta, recibirás un enlace para restablecer tu contraseña.`}
            extra={
              <Button
                type="primary"
                onClick={() => void navigate({ to: "/login" })}
              >
                Volver a iniciar sesión
              </Button>
            }
          />
        ) : (
          <>
            <div className={styles.header}>
              <Typography.Title level={3} className={styles.tightTitle}>
                Recuperar contraseña
              </Typography.Title>
              <Typography.Text type="secondary">
                Ingresa tu correo y te enviaremos un enlace
              </Typography.Text>
            </div>
            <Form
              layout="vertical"
              size="large"
              onFinish={onFinish}
              requiredMark={false}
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
                  prefix={<MailOutlined />}
                  placeholder="tu@correo.com"
                  type="email"
                  autoComplete="email"
                />
              </Form.Item>
              <Form.Item className={styles.tightItem}>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={loading}
                  block
                >
                  Enviar enlace
                </Button>
              </Form.Item>
            </Form>
            <Typography.Paragraph className={styles.centeredNoMargin}>
              <Link to="/login">Volver a iniciar sesión</Link>
            </Typography.Paragraph>
          </>
        )}
      </Card>
    </Flex>
  );
}
