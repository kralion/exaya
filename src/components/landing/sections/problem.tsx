import Reveal from "../reveal";
import styles from "../landing.module.css";

const fricciones = [
  {
    index: "01",
    title: "El pasajero se anota en la libreta y se digita otra vez.",
    text: "Dos registros, dos oportunidades de error y un asiento que puede quedar vendido dos veces.",
  },
  {
    index: "02",
    title: "La encomienda se cobra en el cuaderno y se busca por teléfono.",
    text: "El cliente llama a la agencia porque no tiene cómo ver el estado de su paquete.",
  },
  {
    index: "03",
    title: "El cierre del mes se arma en una hoja de cálculo.",
    text: "Horas cuadrando boletos, guías y caja de cada sede antes de saber cuánto entró.",
  },
];

export default function Problem() {
  return (
    <section className={styles.section} aria-labelledby="problem-title">
      <div className={`${styles.shell} ${styles.split}`}>
        <Reveal>
          <div className={styles.head}>
            <span className={styles.kicker}>El costo de hoy</span>
            <h2 id="problem-title" className={styles.h2}>
              El problema no es vender. Es todo lo que pasa después.
            </h2>
            <p className={styles.lead}>
              La venta toma un minuto. El trabajo real empieza cuando ese dato
              tiene que llegar al manifiesto, a la guía de la encomienda y al
              reporte del mes.
            </p>
          </div>
        </Reveal>

        <Reveal delay={90}>
          <div className={styles.rows}>
            {fricciones.map((item) => (
              <article key={item.index} className={styles.row}>
                <span className={styles.rowIndex}>{item.index}</span>
                <div>
                  <h3 className={styles.rowTitle}>{item.title}</h3>
                  <p className={styles.rowText}>{item.text}</p>
                </div>
              </article>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
