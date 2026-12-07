import Reveal from "../reveal";
import styles from "../landing.module.css";

const preguntas = [
  {
    q: "¿Hay que instalar algo?",
    a: "No. Exaya funciona en el navegador: se entra con usuario y contraseña desde la computadora de la agencia, de la taquilla o de la casa.",
  },
  {
    q: "¿Puedo darle acceso a mi equipo?",
    a: "Sí. Cada persona entra con su propia cuenta y su rol, así que quien vende en mostrador no ve la contabilidad y el administrador sí. Cuando alguien deja la empresa se le quita el acceso sin cambiar las claves de los demás.",
  },
  {
    q: "¿Sirve si tengo varias agencias o sedes?",
    a: "Sí. Se administran las sedes, las rutas y la flota desde un mismo panel, y cada agencia trabaja con la información que le corresponde.",
  },
  {
    q: "¿Mis clientes pueden rastrear su encomienda?",
    a: "Sí. Cada encomienda se registra con un código de rastreo y el cliente consulta el estado del envío desde la página de rastreo, cuando quiera.",
  },
  {
    q: "¿Qué documentos se emiten?",
    a: "Boletos de pasajero, comprobantes de encomienda y el resumen de caja del día, además de los manifiestos de cada viaje con sus pasajeros.",
  },
  {
    q: "¿Cómo se empieza?",
    a: "Crea la cuenta y prueba la plataforma, o escribe para coordinar una demostración con tus rutas. La carga inicial de los datos se hace contigo.",
  },
];

export default function Faq() {
  return (
    <section className={styles.section} aria-labelledby="faq-title">
      <div className={`${styles.shell} ${styles.split}`}>
        <Reveal>
          <div className={styles.head}>
            <span className={styles.kicker}>Preguntas</span>
            <h2 id="faq-title" className={styles.h2}>
              Lo que suelen preguntar antes de decidir.
            </h2>
            <p className={styles.lead}>
              Si el caso no está acá, escribe y se revisa antes de cualquier
              compromiso.
            </p>
          </div>
        </Reveal>

        <Reveal delay={90}>
          <div>
            {preguntas.map((item) => (
              <details key={item.q} className={styles.details}>
                <summary className={styles.summary}>
                  {item.q}
                  <span className={styles.marker} aria-hidden="true" />
                </summary>
                <div className={styles.answer}>
                  <p>{item.a}</p>
                </div>
              </details>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
