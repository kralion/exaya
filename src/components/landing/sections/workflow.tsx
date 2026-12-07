import { Flex, Steps, Tag, Typography } from "antd";
import PageSection from "../section";

const { Title } = Typography;

const pasos = [
  {
    title: "Configura la operación",
    description:
      "Sedes, rutas, buses y tarifas. Cada agencia queda con la información que le toca.",
  },
  {
    title: "Programa los viajes",
    description: "Hora de salida, bus y conductor para cada viaje del día.",
  },
  {
    title: "Vende y despacha",
    description:
      "Boletos con asiento y encomiendas con guía desde cualquier sede.",
  },
  {
    title: "Cierra el día",
    description:
      "Manifiestos, comprobantes y el resumen de caja en un mismo lugar.",
  },
];

export default function Workflow() {
  return (
    <PageSection ariaLabelledBy="workflow-title">
      <Flex vertical gap={32}>
        <Flex vertical gap={16} align="flex-start">
          <Tag>Cómo se arranca</Tag>
          <Title id="workflow-title" level={2} style={{ margin: 0 }}>
            Cuatro pasos, del primer viaje a la primera caja cerrada.
          </Title>
        </Flex>

        <Steps items={pasos} />
      </Flex>
    </PageSection>
  );
}
