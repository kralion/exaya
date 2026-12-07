import Section from "./section";
import SectionHeader from "./section-header";
import { Link } from "@tanstack/react-router";
import {
  Button,
  Card,
  Col,
  Flex,
  Row,
  Space,
  theme,
  Typography,
} from "antd";
import { ArrowRight, CheckCircle, Package, Users } from "lucide-react";

const bloques = [
  {
    eyebrow: "Para tu equipo",
    titulo: "Vende sin pedir el mismo dato dos veces",
    descripcion:
      "El flujo de venta está pensado para el mostrador: elegir viaje, elegir asiento, registrar al pasajero y emitir. Todo en la misma pantalla, sin abrir otra pestaña.",
    puntos: [
      "Asientos ocupados y disponibles a la vista de todos.",
      "Boletos y comprobantes listos para imprimir o enviar.",
      "Cada usuario entra con su propia cuenta y su rol.",
    ],
    cta: { label: "Ver las funciones", to: "/features" },
    icon: Users,
  },
  {
    eyebrow: "Para tus pasajeros",
    titulo: "Que consulten solos y libera tu teléfono",
    descripcion:
      "Cada encomienda y cada boleto tienen un código. Compártelo y tu cliente revisa el estado cuando quiera, sin llamar a la agencia para preguntar dónde está su paquete.",
    puntos: [
      "Rastreo de encomiendas con el código del envío.",
      "Consulta de boletos emitidos por código.",
      "Menos llamadas, menos errores al despachar.",
    ],
    cta: { label: "Ir al rastreo", to: "/encomiendas/rastreo" },
    icon: Package,
  },
] as const;

export default function Capabilities() {
  const { token } = theme.useToken();

  return (
    <Section>
      <SectionHeader
        eyebrow="Cómo te ayuda"
        title="Pensado para taquilla, agencia y despacho"
        description="Exaya no es un ERP genérico: cada pantalla responde a lo que se hace todos los días en una empresa de transporte interprovincial."
      />

      <Space direction="vertical" size={48} className="w-full pt-12">
        {bloques.map((bloque, index) => {
          const Icon = bloque.icon;
          const reversed = index % 2 === 1;

          return (
            <Row
              key={bloque.eyebrow}
              gutter={[{ xs: 0, lg: 48 }, 24]}
              align="middle"
              data-aos="fade-up"
              data-aos-duration="500"
            >
              <Col
                xs={24}
                lg={13}
                className={reversed ? "lg:order-2" : "lg:order-1"}
              >
                <Typography.Text
                  strong
                  className="text-xs uppercase tracking-widest"
                  style={{ color: token.colorPrimary }}
                >
                  {bloque.eyebrow}
                </Typography.Text>
                <Typography.Title level={3} className="!mb-3 !mt-2">
                  {bloque.titulo}
                </Typography.Title>
                <Typography.Paragraph className="!mb-4">
                  {bloque.descripcion}
                </Typography.Paragraph>
                <Link to={bloque.cta.to}>
                  <Button
                    type="link"
                    className="!px-0"
                    icon={<ArrowRight size={16} />}
                    iconPosition="end"
                  >
                    {bloque.cta.label}
                  </Button>
                </Link>
              </Col>

              <Col
                xs={24}
                lg={11}
                className={reversed ? "lg:order-1" : "lg:order-2"}
              >
                <Card
                  className="h-full"
                  styles={{ body: { padding: token.paddingLG } }}
                >
                  <Flex align="center" gap={12} className="pb-4">
                    <span
                      className="flex h-10 w-10 items-center justify-center rounded-xl"
                      style={{
                        background: token.colorPrimaryBg,
                        color: token.colorPrimary,
                      }}
                    >
                      <Icon size={20} />
                    </span>
                    <Typography.Text strong>Lo que ganas</Typography.Text>
                  </Flex>
                  <Space direction="vertical" size={12} className="w-full">
                    {bloque.puntos.map((punto) => (
                      <Flex key={punto} gap={10} align="flex-start">
                        <CheckCircle
                          size={18}
                          className="mt-0.5 shrink-0"
                          style={{ color: token.colorSuccess }}
                        />
                        <Typography.Text>{punto}</Typography.Text>
                      </Flex>
                    ))}
                  </Space>
                </Card>
              </Col>
            </Row>
          );
        })}
      </Space>
    </Section>
  );
}
