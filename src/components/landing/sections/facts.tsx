import styles from "../landing.module.css";

const facts = [
  { label: "Pasajes", value: "Asiento por viaje" },
  { label: "Encomiendas", value: "Rastreo con código" },
  { label: "Programación", value: "Bus y conductor por día" },
  { label: "Contabilidad", value: "Cierre del día" },
];

export default function Facts() {
  return (
    <section aria-label="Qué se gestiona en Exaya" className={styles.shell}>
      <div className={styles.facts}>
        {facts.map((fact) => (
          <div key={fact.label} className={styles.fact}>
            <span className={styles.factLabel}>{fact.label}</span>
            <span className={styles.factValue}>{fact.value}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
