import Section from "./section";
import SectionHeader from "./section-header";
import { Steps } from "antd";

const pasos = [
  {
    title: "Configura tu operación",
    description:
      "Registra tus sedes, rutas, buses y tarifas. Cada agencia queda con su propia información.",
  },
  {
    title: "Programa los viajes",
    description:
      "Define la hora de salida, el bus y el conductor de cada viaje del día.",
  },
  {
    title: "Vende y despacha",
    description:
      "Tu equipo emite boletos y registra encomiendas desde cualquier sede.",
  },
  {
    title: "Cierra el día",
    description:
      "Revisa manifiestos, comprobantes y el resumen contable en un solo lugar.",
  },
];

export default function Workflow() {
  return (
    <Section>
      <SectionHeader
        align="center"
        eyebrow="Así funciona"
        title="De la programación del día al cierre de caja"
        description="Cuatro pasos. El mismo recorrido que ya haces hoy, pero con los datos entrando una sola vez."
      />

      <div className="pt-12" data-aos="fade-up" data-aos-duration="500">
        <Steps labelPlacement="vertical" items={pasos} />
      </div>
    </Section>
  );
}
