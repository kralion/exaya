import { Link } from "@tanstack/react-router";
import Reveal from "../reveal";
import styles from "../landing.module.css";

export default function FinalCta() {
  return (
    <section className={styles.cta} aria-labelledby="cta-title">
      <div className={styles.shell}>
        <Reveal>
          <div className={styles.ctaInner}>
            <span className={styles.kicker}>Para empezar</span>
            <h2 id="cta-title" className={styles.h2}>
              Ordena la operación esta semana.
            </h2>
            <p className={styles.lead}>
              Cuéntanos cuántas sedes y rutas tienes. La demostración se arma
              con tus tarifas y tus propios códigos de comprobante.
            </p>
            <div className={styles.ctaActions}>
              <Link
                to="/contacto"
                className={`${styles.btn} ${styles.btnPrimary}`}
              >
                Solicitar una demostración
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
              <a
                href="https://wa.me/+51914019629"
                className={`${styles.btn} ${styles.btnGhost}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Escribir por WhatsApp
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
