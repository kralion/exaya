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
  Select,
  Tabs,
  Typography,
  theme,
} from "antd";
import { useEffect, useState } from "react";

import { useSupabaseBrowser } from "@/stores/supabase-store";
import { useMessageStore } from "@/stores/message-store";
import { refreshAuth } from "@/auth/auth-lifecycle";
import { useAuth } from "@/hooks/use-auth";
import { useSignUp } from "@/shared/api/auth/queries";
import styles from "@/styles/auth.module.css";

const { TabPane } = Tabs;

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

const slogans = [
  "Crea tu empresa de transporte y gestiona rutas, conductores y pasajeros en tiempo real.",
  "Coordina tu flota de autobuses y lleva el control de cada viaje desde un solo lugar.",
  "Administra boletos, facturas y sedes de tu empresa de transporte de pasajeros.",
  "Optimiza la operación de tu empresa de transporte con sede, conductores y rutas organizadas.",
  "Lleva el control total de tus unidades, conductores y pasajeros en tiempo real.",
];

/** Foto de Pexels (licencia libre). */
const loginImage =
  "https://images.pexels.com/photos/1426516/pexels-photo-1426516.jpeg?auto=compress&cs=tinysrgb&w=1200";

function RegisterPage() {
  const navigate = useNavigate();
  const supabase = useSupabaseBrowser();
  const { status } = useAuth();
  const { token } = theme.useToken();
  const openMessage = useMessageStore((state) => state.openMessage);
  const signUp = useSignUp();
  const [loading, setLoading] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const randomSlogan =
    slogans[Math.floor(Math.random() * slogans.length)];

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
              <Tabs defaultActiveKey="1">
                <TabPane tab="Empresa y sede" key="1">
                  <Form.Item
                    label="Empresa"
                    name="empresaNombre"
                    rules={[
                      {
                        required: true,
                        message: "Ingresa el nombre de tu empresa",
                      },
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
                    rules={[
                      {
                        required: true,
                        message: "Ingresa el nombre de tu sede",
                      },
                    ]}
                  >
                    <Input />
                  </Form.Item>
                  <Form.Item
                    label="Ubicación de la sede"
                    name="sedeUbicacion"
                    rules={[
                      {
                        required: true,
                        message: "Ingresa la ubicación",
                      },
                    ]}
                  >
                    <Input />
                  </Form.Item>
                  <Form.Item label="Serie de boleto" name="serieBoleto">
                    <Select options={SERIES_BOLETO} />
                  </Form.Item>
                  <Form.Item label="Serie de factura" name="serieFactura">
                    <Select options={SERIES_FACTURA} />
                  </Form.Item>
                </TabPane>

                <TabPane tab="Datos y acceso" key="2">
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
                    rules={[
                      { required: true, message: "Ingresa tus nombres" },
                    ]}
                  >
                    <Input autoComplete="given-name" />
                  </Form.Item>
                  <Form.Item
                    label="Apellidos"
                    name="apellidos"
                    rules={[
                      {
                        required: true,
                        message: "Ingresa tus apellidos",
                      },
                    ]}
                  >
                    <Input autoComplete="family-name" />
                  </Form.Item>
                  <Form.Item
                    label="DNI"
                    name="usuarioDni"
                    rules={[
                      { required: true, message: "Ingresa tu DNI" },
                      {
                        pattern: /^\d{8}$/,
                        message: "El DNI debe tener 8 dígitos",
                      },
                    ]}
                  >
                    <Input inputMode="numeric" maxLength={8} />
                  </Form.Item>
                  <Form.Item
                    label="Teléfono"
                    name="telefono"
                    rules={[
                      {
                        required: true,
                        message: "Ingresa tu teléfono",
                      },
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
                      {
                        required: true,
                        message: "Ingresa una contraseña",
                      },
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
                          if (
                            !value ||
                            getFieldValue("password") === value
                          ) {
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
                </TabPane>
              </Tabs>

              <Form.Item>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={loading}
                  block
                >
                  Crear empresa
                </Button>
              </Form.Item>
              <div className={styles.centered}>
                <Link to="/login">Ya tengo cuenta</Link>
              </div>
            </Form>
          </Flex>
        </Col>
      </Row>
    </div>
  );
}
