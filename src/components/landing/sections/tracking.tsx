import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import type { FormEvent } from "react";
import Reveal from "../reveal";
import styles from "../landing.module.css";

export default function Tracking() {
  const navigate = useNavigate();
  const [codigo, setCodigo] = useState("");

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = codigo.trim();
    if (!value) return;
    void navigate({
      to: "/encomiendas/rastreo",
      search: { codigo: value },
    });
  };

  return (
    <section
      className={styles.section}
      id="rastreo"
      aria-labelledby="tracking-title"
    >
      <div className={styles.shell}>
        <Reveal>
          <div className={styles.panel}>
            <div className={styles.head}>
              <span className={styles.kicker}>Rastreo público</span>
              <h2 id="tracking-title" className={styles.h2}>
                El paquete se consulta solo, no por teléfono.
              </h2>
              <p className={styles.lead}>
                Cada encomienda se registra con un código. Cópialo en la guía y
                tu cliente revisa el estado cuando quiera, desde su celular.
              </p>
            </div>

            <form className={styles.form} onSubmit={onSubmit}>
              <label className={styles.label} htmlFor="rastreo-codigo">
                Código de rastreo
              </label>
              <div className={styles.formRow}>
                <input
                  id="rastreo-codigo"
                  name="codigo"
                  type="text"
                  className={styles.input}
                  placeholder="Tu código de rastreo…"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  value={codigo}
                  onChange={(event) => setCodigo(event.target.value)}
                />
                <button
                  type="submit"
                  className={`${styles.btn} ${styles.btnPrimary}`}
                >
                  Rastrear
                </button>
              </div>
              <p className={styles.note}>
                El código se entrega al registrar la encomienda en la agencia.
              </p>
            </form>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
