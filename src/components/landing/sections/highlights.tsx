import Section from "./section";
import SectionHeader from "./section-header";
import { Card, Col, Row, Space, theme, Typography } from "antd";
import { Bus, Package, Ticket } from "lucide-react";

const beneficios = [
  {
    icon: Ticket,
    titulo: "Venta de pasajes en minutos",
    descripcion:
      "Elige el viaje, el asiento disponible y registra al pasajero. El boleto sale emitido desde el mismo panel, sin pasar el dato a otra hoja.",
  },
  {
    icon: Package,
    titulo: "Encomiendas con rastreo",
    descripcion:
      "Registra el envío, cobra en el momento y entrega un código para que tu cliente siga su paquete cuando quiera.",
  },
  {
    icon: Bus,
    titulo: "Programación y flota",
    descripcion:
      "Asigna bus y conductor a cada viaje y revisa la agenda del día completa, sin cruzar datos a mano antes de abrir la taquilla.",
  },
];

export default function Highlights() {
  const { token } = theme.useToken();

  return (
    <Section>
      <SectionHeader
        eyebrow="Todo en un panel"
        title="Deja de operar entre cuadernos, planillas y mensajes"
        description="Cada área de tu empresa trabaja sobre la misma información: lo que se vende en mostrador aparece al instante en el manifiesto y en el resumen contable."
      />

      <Row gutter={[16, 16]} className="pt-10">
        {beneficios.map(({ icon: Icon, titulo, descripcion }, index) => (
          <Col xs={24} md={8} key={titulo}>
            <Card
              hoverable
              className="h-full"
              data-aos="fade-up"
              data-aos-delay={index * 100}
              data-aos-duration="500"
            >
              <Space direction="vertical" size={16}>
                <span
                  className="flex h-11 w-11 items-center justify-center rounded-xl"
                  style={{
                    background: token.colorPrimaryBg,
                    color: token.colorPrimary,
                  }}
                >
                  <Icon size={22} />
                </span>
                <Typography.Title level={4} className="!mb-0">
                  {titulo}
                </Typography.Title>
                <Typography.Paragraph
                  type="secondary"
                  className="!mb-0 text-sm"
                >
                  {descripcion}
                </Typography.Paragraph>
              </Space>
            </Card>
          </Col>
        ))}
      </Row>
    </Section>
  );
}
