import { Link } from "@tanstack/react-router";
import Reveal from "../reveal";
import styles from "../landing.module.css";

const meta = [
  "Sedes ilimitadas",
  "Roles por usuario",
  "Funciona en el navegador",
];

const turnos = [
  { label: "08:30", value: 75 },
  { label: "16:15", value: 62 },
  { label: "10:07", value: 48 },
];

export default function Hero() {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.heroLines} aria-hidden="true" />
      <div className={styles.heroGlow} aria-hidden="true" />

      <div className={`${styles.shell} ${styles.heroGrid}`}>
        <Reveal className={styles.heroCopy}>
          <p className={styles.eyebrow}>
            <span className={styles.eyebrowDot} aria-hidden="true" />
            Operación interprovincial
          </p>

          <h1 id="hero-title" className={styles.h1}>
            Pasajes, encomiendas y caja en un mismo registro.
          </h1>

          <p className={styles.lead}>
            Exaya reemplaza el cuaderno de la taquilla, la planilla del día y
            los mensajes para coordinar viajes. Lo que se vende en el mostrador
            aparece al instante en el manifiesto y en el cierre de caja.
          </p>

          <div className={styles.heroActions}>
            <Link
              to="/contacto"
              className={`${styles.btn} ${styles.btnPrimary}`}
            >
              Agendar una demostración
              <span className={styles.btnIcon} aria-hidden="true">
                <svg
                  viewBox="0 0 12 12"
                  width="10"
                  height="10"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2.6 9.4 9.4 2.6M4.2 2.6h5.2v5.2" />
                </svg>
              </span>
            </Link>
            <Link to="/login" className={`${styles.btn} ${styles.btnQuiet}`}>
              Entrar al panel
            </Link>
          </div>

          <ul className={styles.heroMeta}>
            {meta.map((item) => (
              <li key={item} className={styles.metaItem}>
                <span className={styles.metaDot} aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal delay={110}>
          <figure className={styles.panelWrap}>
            <div className={styles.bezel}>
              <div className={styles.bezelInner}>
                <div className={styles.windowBar}>
                  <span className={styles.windowDot} aria-hidden="true" />
                  <span className={styles.windowDot} aria-hidden="true" />
                  <span className={styles.windowDot} aria-hidden="true" />
                  <span className={styles.windowLabel}>exaya · panel</span>
                </div>

                <div className={styles.panelBody} aria-hidden="true">
                  <div className={styles.panelCard}>
                    <span className={styles.panelKicker}>Viajes del día</span>
                    <span className={styles.panelValue}>
                      3<span className={styles.panelValueSmall}>/3</span>
                    </span>
                    <div className={styles.panelRows}>
                      <div className={styles.panelRow}>
                        <span>Salida</span>
                        <span>08:30</span>
                      </div>
                      <div className={styles.panelRow}>
                        <span>Bus</span>
                        <span>AYC-204</span>
                      </div>
                      <div className={styles.panelRow}>
                        <span>Ruta</span>
                        <span>HYO-AYA</span>
                      </div>
                    </div>
                  </div>

                  <div className={styles.panelCard}>
                    <span className={styles.panelKicker}>
                      Ocupación por turno
                    </span>
                    <div className={styles.bars}>
                      {turnos.map((turno) => (
                        <div key={turno.label} className={styles.bar}>
                          <span>{turno.label}</span>
                          <span className={styles.barTrack}>
                            <span
                              className={styles.barFill}
                              style={{ width: `${turno.value}%` }}
                            />
                          </span>
                          <span>{turno.value}%</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className={`${styles.panelCard} ${styles.panelWide}`}>
                    <span className={styles.panelKicker}>
                      Comprobantes emitidos
                    </span>
                    <div className={styles.panelRows}>
                      <div className={styles.panelRow}>
                        <span>Boleto</span>
                        <span>AG001-0040</span>
                      </div>
                      <div className={styles.panelRow}>
                        <span>Encomienda</span>
                        <span>EAG001-002</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <figcaption className={styles.panelCaption}>
              Viajes del día, comprobantes e índice de ocupación
            </figcaption>
          </figure>
        </Reveal>
      </div>
    </section>
  );
}
