import Reveal from "../reveal";
import styles from "../landing.module.css";

const ledger = [
  { left: "Viaje 08:30 · Puno", right: "12/18" },
  { left: "Boleto AG001-0040", right: "S/ 50" },
  { left: "Encomienda EAG001-002", right: "S/ 18" },
  { left: "Caja del día", right: "cerrada" },
];

export default function Bento() {
  return (
    <section className={styles.section} aria-labelledby="bento-title">
      <div className={styles.shell}>
        <Reveal>
          <div className={`${styles.head} ${styles.headWide}`}>
            <span className={styles.kicker}>Lo que cambia</span>
            <h2 id="bento-title" className={styles.h2}>
              Cada venta entra una vez y sale como manifiesto, guía y caja.
            </h2>
          </div>
        </Reveal>

        <Reveal delay={70}>
          <div className={styles.bento}>
            <article className={`${styles.card} ${styles.bLarge}`}>
              <span className={styles.cardKicker}>Un solo registro</span>
              <h3 className={styles.cardTitle}>
                El pasajero, la encomienda y el comprobante nacen de la misma
                venta.
              </h3>
              <p className={styles.cardText}>
                No hay una segunda digitación al final del día. El manifiesto y
                el reporte contable se arman con lo que ya se registró en el
                mostrador.
              </p>
              <div className={styles.ledger}>
                {ledger.map((row) => (
                  <div key={row.left} className={styles.ledgerRow}>
                    <span>{row.left}</span>
                    <span>{row.right}</span>
                  </div>
                ))}
              </div>
            </article>

            <article className={`${styles.card} ${styles.bSmall}`}>
              <span className={styles.cardKicker}>Pasajes</span>
              <h3 className={styles.cardTitle}>Asientos ocupados a la vista</h3>
              <p className={styles.cardText}>
                Elige el asiento libre, registra al pasajero y emite el boleto
                sin salir del mostrador.
              </p>
            </article>

            <article className={`${styles.card} ${styles.bSmall}`}>
              <span className={styles.cardKicker}>Encomiendas</span>
              <h3 className={styles.cardTitle}>Un código para rastrear</h3>
              <p className={styles.cardText}>
                Registra el envío, cobra en el momento y entrega la guía con su
                código de rastreo.
              </p>
            </article>

            <article className={`${styles.card} ${styles.bHalf}`}>
              <span className={styles.cardKicker}>Programación</span>
              <h3 className={styles.cardTitle}>Bus y conductor por viaje</h3>
              <p className={styles.cardText}>
                La agenda del día queda clara para la taquilla y para el
                despacho de la terminal.
              </p>
            </article>

            <article className={`${styles.card} ${styles.bHalf}`}>
              <span className={styles.cardKicker}>Contabilidad</span>
              <h3 className={styles.cardTitle}>Cierre de caja sin cuadrar</h3>
              <p className={styles.cardText}>
                Manifiestos, comprobantes y el resumen del día en el mismo lugar
                donde se vendió.
              </p>
            </article>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
