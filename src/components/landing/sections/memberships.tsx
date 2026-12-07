import { planes } from "@/shared/landing/planes";
import { PricingModal } from "@/components/landing/pricing-modal";
import { CheckOutlined } from "@ant-design/icons";
import {
  Badge,
  Card,
  Col,
  Flex,
  List,
  Row,
  Space,
  Tag,
  Typography,
} from "antd";
import PageSection from "../section";

const { Title, Paragraph, Text } = Typography;

export default function Memberships() {
  return (
    <PageSection id="membresias" ariaLabelledBy="plans-title">
      <Flex vertical gap={32}>
        <Flex vertical gap={16} align="flex-start">
          <Tag>Membresías</Tag>
          <Title id="plans-title" level={2} style={{ margin: 0 }}>
            Empieza gratis. Paga cuando la operación lo pida.
          </Title>
          <Paragraph type="secondary" style={{ margin: 0 }}>
            Un plan para la agencia que recién ordena sus pasajes y otro para la
            que ya suma encomiendas y programación de flota.
          </Paragraph>
        </Flex>

        <Row gutter={[16, 16]}>
          {planes.map((plan, index) => {
            const recommended = index === planes.length - 1;

            const card = (
              <Card title={plan.planTitle} style={{ height: "100%" }}>
                <Flex vertical gap={16}>
                  <Space align="baseline" size={4}>
                    <Title level={3} style={{ margin: 0 }}>
                      {plan.planPrice}
                    </Title>
                    <Text type="secondary">{plan.planTimeCharger}</Text>
                  </Space>

                  <Text type="secondary">{plan.planDescription}</Text>

                  <List
                    size="small"
                    dataSource={plan.planFeatures}
                    renderItem={(feature) => (
                      <List.Item>
                        <Space size={8}>
                          <CheckOutlined />
                          <Text>{feature}</Text>
                        </Space>
                      </List.Item>
                    )}
                  />

                  <PricingModal />
                </Flex>
              </Card>
            );

            return (
              <Col key={plan.planTitle} xs={24} md={12}>
                {recommended ? (
                  <Badge.Ribbon text="Recomendado" color="gold">
                    {card}
                  </Badge.Ribbon>
                ) : (
                  card
                )}
              </Col>
            );
          })}
        </Row>
      </Flex>
    </PageSection>
  );
}
