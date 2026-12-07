import Section from "./section";
import { Link } from "@tanstack/react-router";
import { Button, Card, Col, Flex, Row, theme, Typography } from "antd";
import { Package, Search } from "lucide-react";

export default function Tracking() {
  const { token } = theme.useToken();

  return (
    <Section>
      <Card data-aos="fade-up" data-aos-duration="500">
        <Row
          gutter={[{ xs: 0, md: 24 }, 20]}
          align="middle"
          justify="space-between"
        >
          <Col xs={24} md={16}>
            <Flex gap={16} align="flex-start">
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                style={{
                  background: token.colorPrimaryBg,
                  color: token.colorPrimary,
                }}
              >
                <Package size={22} />
              </span>
              <div>
                <Typography.Title level={3} className="!mb-1">
                  Tus pasajeros pueden seguir su encomienda
                </Typography.Title>
                <Typography.Paragraph
                  type="secondary"
                  className="!mb-0 !text-base"
                >
                  Cada envío genera un código de rastreo. Compártelo y tu
                  cliente consulta el estado del paquete cuando quiera, sin
                  escribirle a la agencia para preguntar.
                </Typography.Paragraph>
              </div>
            </Flex>
          </Col>

          <Col xs={24} md={8}>
            <Link to="/encomiendas/rastreo" className="block w-full">
              <Button
                type="primary"
                size="large"
                icon={<Search size={18} />}
                block
              >
                Rastrear una encomienda
              </Button>
            </Link>
          </Col>
        </Row>
      </Card>
    </Section>
  );
}
