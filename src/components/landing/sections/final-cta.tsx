import Section from "./section";
import { Link } from "@tanstack/react-router";
import { Button, Card, Flex, Space, Typography } from "antd";

export default function FinalCta() {
  return (
    <Section>
      <Card className="text-center" data-aos="fade-up" data-aos-duration="500">
        <Space direction="vertical" size={16} className="w-full">
          <Typography.Title level={2} className="!mb-0 !text-3xl lg:!text-4xl">
            Ordena tu operación esta misma semana
          </Typography.Title>

          <Typography.Paragraph
            type="secondary"
            className="!mx-auto !mb-0 max-w-xl !text-base lg:!text-lg"
          >
            Cuéntanos cómo operas hoy y preparamos una demostración con tus
            rutas, tus sedes y tus tarifas. Sin compromiso y sin cambiar tus
            procesos de un día para otro.
          </Typography.Paragraph>

          <Flex wrap gap={12} justify="center" className="pt-2">
            <Link to="/contacto">
              <Button type="primary" size="large">
                Solicitar una demo
              </Button>
            </Link>
            <Link to="/registro">
              <Button size="large">Crear una cuenta</Button>
            </Link>
          </Flex>

          <Typography.Text type="secondary" className="text-xs">
            ¿Prefieres escribirnos directo?{" "}
            <Typography.Link
              href="https://wa.me/+51914019629"
              target="_blank"
              rel="noopener noreferrer"
            >
              Habla con nosotros por WhatsApp
            </Typography.Link>
          </Typography.Text>
        </Space>
      </Card>
    </Section>
  );
}
