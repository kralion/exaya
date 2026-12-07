import FeatureCard from "@/components/ui/features/card";
import { Col, Flex, Row, Tag, Typography } from "antd";
import PageSection from "../section";

const { Title, Paragraph } = Typography;

const cards = [
  {
    cardTitle: "Operaciones en tiempo real",
    cardDescription:
      "Visualiza viajes, ocupación y ventas con información actualizada.",
    cardImage: "https://cdn-icons-png.flaticon.com/128/3659/3659899.png",
    delay: "0",
  },
  {
    cardTitle: "Encomiendas y rastreo",
    cardDescription:
      "Registra envíos y permite a tus clientes consultar el estado.",
    cardImage: "https://cdn-icons-png.flaticon.com/128/709/709790.png",
    delay: "100",
  },
  {
    cardTitle: "Roles y sedes",
    cardDescription:
      "Administra usuarios, permisos y agencias desde un solo lugar.",
    cardImage: "https://cdn-icons-png.flaticon.com/128/3135/3135715.png",
    delay: "200",
  },
];

export default function Features() {
  return (
    <PageSection id="funciones" ariaLabelledBy="features-title">
      <Flex vertical gap={32}>
        <Flex vertical gap={16} align="flex-start">
          <Tag>Funciones</Tag>
          <Title id="features-title" level={2} style={{ margin: 0 }}>
            Todo lo que la agencia necesita, en un solo panel.
          </Title>
          <Paragraph type="secondary" style={{ margin: 0 }}>
            Vender, despachar y cerrar el día desde el mismo lugar donde se
            registró la venta.
          </Paragraph>
        </Flex>

        <Row gutter={[24, 24]}>
          {cards.map((card) => (
            <Col key={card.cardTitle} xs={24} md={12} lg={8}>
              <FeatureCard {...card} />
            </Col>
          ))}
        </Row>
      </Flex>
    </PageSection>
  );
}
