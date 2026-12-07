import Reveal from "../reveal";
import styles from "../landing.module.css";

const pasos = [
  {
    index: "01",
    title: "Configura la operación",
    text: "Sedes, rutas, buses y tarifas. Cada agencia queda con la información que le toca.",
  },
  {
    index: "02",
    title: "Programa los viajes",
    text: "Hora de salida, bus y conductor para cada viaje del día.",
  },
  {
    index: "03",
    title: "Vende y despacha",
    text: "Boletos con asiento y encomiendas con guía desde cualquier sede.",
  },
  {
    index: "04",
    title: "Cierra el día",
    text: "Manifiestos, comprobantes y el resumen de caja en un mismo lugar.",
  },
];

export default function Workflow() {
  return (
    <section className={styles.section} aria-labelledby="workflow-title">
      <div className={styles.shell}>
        <Reveal>
          <div className={`${styles.head} ${styles.headWide}`}>
            <span className={styles.kicker}>Cómo se arranca</span>
            <h2 id="workflow-title" className={styles.h2}>
              Cuatro pasos, del primer viaje a la primera caja cerrada.
            </h2>
          </div>
        </Reveal>

        <Reveal delay={70}>
          <div className={styles.steps}>
            {pasos.map((paso) => (
              <article key={paso.index} className={styles.step}>
                <span className={styles.stepIndex}>{paso.index}</span>
                <h3 className={styles.stepTitle}>{paso.title}</h3>
                <p className={styles.stepText}>{paso.text}</p>
              </article>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
