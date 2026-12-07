import { landingMedia } from "@/shared/landing/media";
import { ArrowRightOutlined } from "@ant-design/icons";
import { Link } from "@tanstack/react-router";
import {
  Button,
  Carousel,
  Flex,
  Image,
  Space,
  Tag,
  Typography,
} from "antd";
import PageSection from "../section";

const { Title, Paragraph } = Typography;

export default function Hero() {
  return (
    <PageSection ariaLabelledBy="hero-title">
      <Flex vertical gap={48}>
        <Flex vertical gap={16} align="center" style={{ textAlign: "center" }}>
          <Tag>Operación interprovincial</Tag>

          <Title id="hero-title" level={1} style={{ margin: 0 }}>
            Pasajes, encomiendas y caja en un mismo registro.
          </Title>

          <Paragraph
            type="secondary"
            style={{ fontSize: 16, margin: 0, maxWidth: 720 }}
          >
            Exaya reemplaza el cuaderno de la taquilla, la planilla del día y
            los mensajes para coordinar viajes. Lo que se vende en el mostrador
            aparece al instante en el manifiesto y en el cierre de caja.
          </Paragraph>

          <Space wrap>
            <Link to="/contacto">
              <Button
                type="primary"
                size="large"
                icon={<ArrowRightOutlined />}
                iconPosition="end"
              >
                Agendar una demostración
              </Button>
            </Link>
            <Link to="/login">
              <Button size="large">Entrar al panel</Button>
            </Link>
          </Space>
        </Flex>

        <Carousel autoplay autoplaySpeed={3000} dots draggable>
          {landingMedia.heroSlides.map((slide, index) => (
            <div key={`${slide.src}-${index}`}>
              <Image
                src={slide.src}
                alt={slide.alt}
                width="100%"
                preview={false}
              />
            </div>
          ))}
        </Carousel>
      </Flex>
    </PageSection>
  );
}
