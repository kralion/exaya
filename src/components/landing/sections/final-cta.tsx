import { ArrowRightOutlined } from "@ant-design/icons";
import { Link } from "@tanstack/react-router";
import { Button, Card, Flex, Space, Tag, Typography } from "antd";
import PageSection from "../section";

const { Title, Paragraph } = Typography;

export default function FinalCta() {
  return (
    <PageSection ariaLabelledBy="cta-title">
      <Card>
        <Flex vertical gap={16} align="center">
          <Tag>Para empezar</Tag>
          <Title id="cta-title" level={2} style={{ margin: 0 }}>
            Ordena la operación esta semana.
          </Title>
          <Paragraph
            type="secondary"
            style={{ margin: 0, textAlign: "center" }}
          >
            Cuéntanos cuántas sedes y rutas tienes. La demostración se arma con
            tus tarifas y tus propios códigos de comprobante.
          </Paragraph>

          <Space wrap>
            <Link to="/contacto">
              <Button
                type="primary"
                size="large"
                icon={<ArrowRightOutlined />}
                iconPosition="end"
              >
                Solicitar una demostración
              </Button>
            </Link>
            <Button
              size="large"
              href="https://wa.me/+51914019629"
              target="_blank"
              rel="noopener noreferrer"
            >
              Escribir por WhatsApp
            </Button>
          </Space>
        </Flex>
      </Card>
    </PageSection>
  );
}
