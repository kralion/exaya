import Section from "./section";
import SectionHeader from "./section-header";
import { Col, Collapse, Row, Typography } from "antd";

const preguntas = [
  {
    key: "instalacion",
    label: "¿Tengo que instalar algún programa?",
    children: (
      <Typography.Paragraph className="!mb-0">
        No. Exaya funciona en el navegador: entras con tu usuario y tu
        contraseña desde la computadora de la agencia, de la taquilla o de tu
        casa.
      </Typography.Paragraph>
    ),
  },
  {
    key: "equipo",
    label: "¿Puedo darle acceso a mi equipo?",
    children: (
      <Typography.Paragraph className="!mb-0">
        Sí. Cada persona entra con su propia cuenta y su rol, así que el que
        vende en mostrador no ve la contabilidad y el administrador sí. Cuando
        alguien deja la empresa, le quitas el acceso sin cambiar las claves de
        los demás.
      </Typography.Paragraph>
    ),
  },
  {
    key: "sedes",
    label: "¿Sirve si tengo varias agencias o sedes?",
    children: (
      <Typography.Paragraph className="!mb-0">
        Sí. Puedes administrar tus sedes, tus rutas y tu flota desde un mismo
        panel, y cada agencia trabaja con la información que le corresponde.
      </Typography.Paragraph>
    ),
  },
  {
    key: "rastreo",
    label: "¿Mis clientes pueden rastrear su encomienda?",
    children: (
      <Typography.Paragraph className="!mb-0">
        Sí. Cada encomienda se registra con un código de rastreo y tu cliente
        consulta el estado del envío desde la página de rastreo, cuando quiera.
      </Typography.Paragraph>
    ),
  },
  {
    key: "comprobantes",
    label: "¿Qué documentos puedo emitir?",
    children: (
      <Typography.Paragraph className="!mb-0">
        Boletos de pasajero, comprobantes de encomienda y el resumen de caja del
        día, además de los manifiestos de cada viaje con sus pasajeros.
      </Typography.Paragraph>
    ),
  },
  {
    key: "empezar",
    label: "¿Cómo empiezo?",
    children: (
      <Typography.Paragraph className="!mb-0">
        Crea tu cuenta y prueba la plataforma, o escríbenos para coordinar una
        demostración con tus rutas. Te acompañamos en la carga inicial de tus
        datos.
      </Typography.Paragraph>
    ),
  },
];

export default function Faq() {
  return (
    <Section>
      <Row gutter={[{ xs: 0, lg: 48 }, 24]}>
        <Col xs={24} lg={10}>
          <SectionHeader
            eyebrow="Preguntas frecuentes"
            title="Lo que suelen preguntarnos"
            description="Si tu caso no está acá, escríbenos y lo revisamos contigo antes de que decidas."
          />
        </Col>

        <Col xs={24} lg={14}>
          <Collapse
            ghost
            expandIconPosition="end"
            defaultActiveKey={["instalacion"]}
            items={preguntas}
          />
        </Col>
      </Row>
    </Section>
  );
}
