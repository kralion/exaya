import Section from "./section";
import SectionHeader from "./section-header";
import { PricingModal } from "@/components/landing/pricing-modal";
import { planes } from "@/shared/landing/planes";
import { Link } from "@tanstack/react-router";
import {
  Button,
  Card,
  Col,
  Divider,
  Flex,
  Row,
  Space,
  Tag,
  theme,
  Typography,
} from "antd";
import { CheckCircle } from "lucide-react";

export default function Memberships() {
  const { token } = theme.useToken();

  return (
    <Section id="membresias">
      <SectionHeader
        align="center"
        eyebrow="Membresías"
        title="Empieza gratis y crece cuando lo necesites"
        description="Prueba el plan Básico con tu operación real y pasa al Profesional cuando sumes encomiendas y programación avanzada."
      />

      <Row gutter={[16, 16]} justify="center" className="pt-10">
        {planes.map((plan, index) => (
          <Col xs={24} md={12} lg={10} key={plan.planTitle}>
            <Card
              hoverable
              className="h-full"
              data-aos="fade-up"
              data-aos-delay={index * 100}
              data-aos-duration="500"
            >
              <Space direction="vertical" size={12} className="w-full">
                <Flex align="center" justify="space-between" gap={8}>
                  <Typography.Title level={4} className="!mb-0">
                    {plan.planTitle}
                  </Typography.Title>
                  {index === planes.length - 1 ? (
                    <Tag color="gold" className="!m-0">
                      Recomendado
                    </Tag>
                  ) : null}
                </Flex>

                <Typography.Text type="secondary" className="text-sm">
                  {plan.planDescription}
                </Typography.Text>

                <Flex align="baseline" gap={6}>
                  <Typography.Text strong className="!text-3xl">
                    {plan.planPrice}
                  </Typography.Text>
                  <Typography.Text type="secondary">
                    {plan.planTimeCharger}
                  </Typography.Text>
                </Flex>

                <Divider className="!my-1" />

                <Space direction="vertical" size={10} className="w-full">
                  {plan.planFeatures.map((feature) => (
                    <Flex key={feature} gap={10} align="center">
                      <CheckCircle
                        size={18}
                        style={{ color: token.colorSuccess }}
                      />
                      <Typography.Text>{feature}</Typography.Text>
                    </Flex>
                  ))}
                </Space>

                <PricingModal
                  trigger={
                    <Button
                      type={index === planes.length - 1 ? "primary" : "default"}
                      size="large"
                      block
                      className="mt-2"
                    >
                      Adquirir {plan.planTitle}
                    </Button>
                  }
                />
              </Space>
            </Card>
          </Col>
        ))}
      </Row>

      <div className="pt-8 text-center">
        <Link to="/planes">
          <Button type="link">Ver el detalle de las membresías</Button>
        </Link>
      </div>
    </Section>
  );
}
