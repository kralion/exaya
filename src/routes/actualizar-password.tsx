import {
  createFileRoute,
  Link,
  useNavigate,
  useRouter,
} from "@tanstack/react-router";
import {
  Button,
  Card,
  Flex,
  Form,
  Input,
  Result,
  Spin,
  Typography,
} from "antd";
import { LockOutlined } from "@ant-design/icons";
import { useEffect, useState } from "react";

import { useSupabaseBrowser } from "@/stores/supabase-store";
import { useMessageStore } from "@/stores/message-store";
import styles from "@/styles/auth.module.css";

/**
 * Step 2 of the password recovery: the emailed link lands here with a PKCE code.
 * The browser client (`detectSessionInUrl` is on in browsers) exchanges it, which
 * signs the user in, and only then is the form usable.
 *
 * Deliberately no `beforeLoad` redirect on an existing session: on this route a
 * session is the proof that the link was valid.
 */
export const Route = createFileRoute("/actualizar-password")({
  component: UpdatePasswordPage,
});

type LinkStatus = "checking" | "ready" | "invalid";

function UpdatePasswordPage() {
  const supabase = useSupabaseBrowser();
  const router = useRouter();
  const navigate = useNavigate();
  const openMessage = useMessageStore((state) => state.openMessage);
  const [status, setStatus] = useState<LinkStatus>("checking");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      // SIGNED_IN / PASSWORD_RECOVERY arrive after the code exchange;
      // INITIAL_SESSION covers a page reload while the recovery session lives.
      if (session && event !== "SIGNED_OUT") {
        setStatus("ready");
      }
    });

    void supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) setStatus("ready");
    });

    // No session after the exchange means the link expired or was reused.
    const timeout = window.setTimeout(() => {
      if (active)
        setStatus((current) => (current === "checking" ? "invalid" : current));
    }, 5000);

    return () => {
      active = false;
      window.clearTimeout(timeout);
      subscription.unsubscribe();
    };
  }, [supabase]);

  const onFinish = async (values: { password: string }) => {
    setLoading(true);
    const { error } = await supabase.auth.updateUser({
      password: values.password,
    });

    if (error) {
      setLoading(false);
      openMessage({ type: "error", content: error.message });
      return;
    }

    // The recovery session exists to set the password only; send the user to a
    // normal login instead of leaving them inside the app.
    await supabase.auth.signOut();
    await router.invalidate();
    setLoading(false);
    openMessage({
      type: "success",
      content: "Contraseña actualizada. Inicia sesión con ella.",
    });
    await navigate({ to: "/login" });
  };

  return (
    <Flex
      align="center"
      justify="center"
      style={{ minHeight: "100vh", padding: 24 }}
    >
      <Card style={{ width: "100%", maxWidth: 384 }}>
        {status === "checking" ? (
          <Flex align="center" justify="center" style={{ padding: 24 }}>
            <Spin />
          </Flex>
        ) : status === "invalid" ? (
          <Result
            status="warning"
            title="Enlace inválido o expirado"
            subTitle="Solicita uno nuevo desde la página de recuperación."
            extra={
              <Link to="/recuperar-password">
                <Button type="primary">Pedir otro enlace</Button>
              </Link>
            }
          />
        ) : (
          <>
            <div className={styles.header}>
              <Typography.Title level={3} className={styles.tightTitle}>
                Nueva contraseña
              </Typography.Title>
              <Typography.Text type="secondary">
                Usa al menos 8 caracteres
              </Typography.Text>
            </div>
            <Form
              layout="vertical"
              size="large"
              onFinish={onFinish}
              requiredMark={false}
            >
              <Form.Item
                label="Contraseña"
                name="password"
                rules={[
                  { required: true, message: "Ingresa una contraseña" },
                  { min: 8, message: "Mínimo 8 caracteres" },
                  { max: 72, message: "Máximo 72 caracteres" },
                ]}
              >
                <Input.Password
                  prefix={<LockOutlined />}
                  autoComplete="new-password"
                />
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
                <Input.Password
                  prefix={<LockOutlined />}
                  autoComplete="new-password"
                />
              </Form.Item>
              <Form.Item className={styles.noMargin}>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={loading}
                  block
                >
                  Guardar contraseña
                </Button>
              </Form.Item>
            </Form>
          </>
        )}
      </Card>
    </Flex>
  );
}
