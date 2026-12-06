import heroBus from "@/assets/images/landing-bus.jpg";
import LandingLayout from "@/components/landing/landing-layout";
import { createFileRoute } from "@tanstack/react-router";
import { Button, Card, Col, Image, Row, Steps, Typography } from "antd";

export const Route = createFileRoute("/")({
  component: Index,
});

const beneficios = [
  {
    titulo: "Venta de pasajes",
    descripcion:
      "Asigna asientos por viaje, registra a cada pasajero y emite el boleto desde el mismo panel.",
  },
  {
    titulo: "Encomiendas con rastreo",
    descripcion:
      "Registra envíos y cobra al momento. Tus clientes siguen su paquete con el código de rastreo.",
  },
  {
    titulo: "Flota y conductores",
    descripcion:
      "Asigna buses y conductores a cada viaje y mantén la programación al día.",
  },
];

const pasos = [
  {
    title: "Programa tus viajes",
    description:
      "Define ruta, hora de salida, tarifas y el bus de cada viaje.",
  },
  {
    title: "Vende pasajes y encomiendas",
    description: "Tu equipo vende desde el panel, con su usuario y su rol.",
  },
  {
    title: "Controla la operación",
    description:
      "Revisa manifiestos, comprobantes y el resumen contable del día.",
  },
];

function Index() {
  return (
    <LandingLayout>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 text-left lg:grid-cols-2 lg:gap-16">
        <div className="space-y-6">
          <Typography.Title level={1} className="!mb-0 !text-3xl lg:!text-5xl">
            Gestiona tu transporte interprovincial desde un solo panel
          </Typography.Title>
          <Typography.Paragraph className="text-lg">
            Pasajes, encomiendas, buses y conductores en una sola plataforma,
            para que tu equipo venda y opere sin cambiar de herramienta.
          </Typography.Paragraph>
          <div className="flex flex-wrap gap-3">
            <Button type="primary" size="large" href="/login">
              Iniciar sesión
            </Button>
            <Button size="large" href="/features">
              Ver funciones
            </Button>
          </div>
        </div>
        <Image
          src={heroBus}
          alt="Bus interprovincial en carretera"
          preview={false}
        />
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16">
        <Row gutter={[16, 16]}>
          {beneficios.map((beneficio) => (
            <Col xs={24} md={8} key={beneficio.titulo}>
              <Card className="h-full text-left">
                <Typography.Title level={4}>
                  {beneficio.titulo}
                </Typography.Title>
                <Typography.Paragraph>
                  {beneficio.descripcion}
                </Typography.Paragraph>
              </Card>
            </Col>
          ))}
        </Row>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-4 pb-16 text-left lg:grid-cols-2">
        <div className="space-y-2">
          <Typography.Title level={2}>Así funciona</Typography.Title>
          <Typography.Paragraph>
            Tres pasos para pasar de la programación del día a la venta y el
            cierre de caja.
          </Typography.Paragraph>
        </div>
        <Steps direction="vertical" items={pasos} />
      </section>

      <section className="mx-auto max-w-4xl px-4 pb-24">
        <Card className="text-center">
          <Typography.Title level={3}>
            ¿Listo para ordenar tu operación?
          </Typography.Title>
          <Typography.Paragraph>
            Cuéntanos cómo opera tu empresa y coordinamos una demostración.
          </Typography.Paragraph>
          <Button type="primary" size="large" href="/contacto">
            Solicitar una demo
          </Button>
        </Card>
      </section>
    </LandingLayout>
  );
}
