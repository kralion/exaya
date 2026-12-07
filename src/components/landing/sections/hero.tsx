import exayaDark from "@/assets/images/exaya-dark.png";
import exayaLight from "@/assets/images/exaya-light.png";
import { useSession } from "@/hooks/use-session";
import { Link } from "@tanstack/react-router";
import {
  Button,
  Card,
  Col,
  Flex,
  Row,
  Space,
  Tag,
  theme,
  Typography,
} from "antd";
import {
  ArrowRight,
  Bus,
  CheckCircle,
  Package,
  Ticket,
  Wallet,
} from "lucide-react";

const pilares = [
  { icon: Ticket, label: "Pasajes y boletos" },
  { icon: Package, label: "Encomiendas con rastreo" },
  { icon: Bus, label: "Buses y conductores" },
  { icon: Wallet, label: "Cierre contable" },
];

const garantias = [
  "Funciona en el navegador",
  "Varias sedes y roles",
  "Sin instalación",
];

export default function Hero() {
  const { token } = theme.useToken();
  const { data: session } = useSession();
  const destino = session ? "/dashboard" : "/login";

  return (
    <section className="mx-auto w-full max-w-6xl px-4 pb-6 pt-2 text-left">
      <Row gutter={[{ xs: 0, lg: 48 }, 40]} align="middle">
        <Col xs={24} lg={12}>
          <Space direction="vertical" size={24} className="w-full">
            <Tag color="gold" className="!m-0 !rounded-full !px-3 !py-1">
              Plataforma para transporte interprovincial
            </Tag>

            <Typography.Title
              level={1}
              className="!mb-0 !text-4xl !leading-tight lg:!text-5xl"
            >
              Toda tu operación de transporte, en un solo panel
            </Typography.Title>

            <Typography.Paragraph className="!mb-0 !text-base lg:!text-lg">
              Exaya reúne pasajes, encomiendas, programación de viajes y cierre
              contable en una sola plataforma. Tu equipo vende más rápido y deja
              de perseguir cuadernos, planillas y mensajes sueltos.
            </Typography.Paragraph>

            <Flex wrap gap={12}>
              <Link to={destino}>
                <Button
                  type="primary"
                  size="large"
                  icon={<ArrowRight size={18} />}
                  iconPosition="end"
                >
                  {session ? "Ir al panel" : "Iniciar sesión"}
                </Button>
              </Link>
              <Link to="/contacto">
                <Button size="large">Solicitar una demo</Button>
              </Link>
            </Flex>

            <Flex wrap gap={24}>
              {garantias.map((garantia) => (
                <Flex key={garantia} align="center" gap={8}>
                  <CheckCircle
                    size={16}
                    style={{ color: token.colorSuccess }}
                  />
                  <Typography.Text type="secondary" className="text-sm">
                    {garantia}
                  </Typography.Text>
                </Flex>
              ))}
            </Flex>
          </Space>
        </Col>

        <Col xs={24} lg={12}>
          <Card
            data-aos="fade-left"
            className="overflow-hidden"
            styles={{ body: { padding: 0 } }}
          >
            <img
              src={exayaLight}
              alt="Panel de operación de Exaya"
              className="block w-full dark:hidden"
            />
            <img
              src={exayaDark}
              alt="Panel de operación de Exaya en modo oscuro"
              className="hidden w-full dark:block"
            />
          </Card>
          <Typography.Text
            type="secondary"
            className="mt-3 block text-center text-xs"
          >
            Panel de operación: viajes del día, comprobantes e índice de
            progreso
          </Typography.Text>
        </Col>
      </Row>

      <Row gutter={[16, 16]} className="pt-14">
        {pilares.map(({ icon: Icon, label }) => (
          <Col xs={12} md={6} key={label}>
            <Flex
              align="center"
              gap={10}
              className="rounded-xl border border-solid px-3 py-3"
              style={{ borderColor: token.colorBorderSecondary }}
            >
              <Icon size={18} style={{ color: token.colorPrimary }} />
              <Typography.Text className="text-xs font-medium lg:text-sm">
                {label}
              </Typography.Text>
            </Flex>
          </Col>
        ))}
      </Row>
    </section>
  );
}
