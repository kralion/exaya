import { planes } from "@/shared/landing/planes";
import { Link } from "@tanstack/react-router";
import Reveal from "../reveal";
import styles from "../landing.module.css";

export default function Memberships() {
  return (
    <section
      className={styles.section}
      id="membresias"
      aria-labelledby="plans-title"
    >
      <div className={styles.shell}>
        <Reveal>
          <div className={`${styles.head} ${styles.headWide}`}>
            <span className={styles.kicker}>Membresías</span>
            <h2 id="plans-title" className={styles.h2}>
              Empieza gratis. Paga cuando la operación lo pida.
            </h2>
            <p className={styles.lead}>
              Un plan para la agencia que recién ordena sus pasajes y otro para
              la que ya suma encomiendas y programación de flota.
            </p>
          </div>
        </Reveal>

        <Reveal delay={70}>
          <div className={styles.plans}>
            {planes.map((plan, index) => (
              <article key={plan.planTitle} className={styles.plan}>
                {index === planes.length - 1 ? (
                  <span className={styles.badge}>Recomendado</span>
                ) : null}

                <div className={styles.planHead}>
                  <h3 className={styles.planName}>{plan.planTitle}</h3>
                </div>

                <p className={styles.planPrice}>
                  <span className={styles.price}>{plan.planPrice}</span>
                  <span className={styles.priceUnit}>
                    {plan.planTimeCharger}
                  </span>
                </p>

                <p className={styles.planText}>{plan.planDescription}</p>

                <ul className={styles.planList}>
                  {plan.planFeatures.map((feature) => (
                    <li key={feature} className={styles.planItem}>
                      <span className={styles.tick} aria-hidden="true">
                        ✓
                      </span>
                      {feature}
                    </li>
                  ))}
                </ul>

                <Link
                  to="/planes"
                  className={`${styles.btn} ${
                    index === planes.length - 1
                      ? styles.btnPrimary
                      : styles.btnGhost
                  }`}
                >
                  Ver el plan {plan.planTitle}
                </Link>
              </article>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
