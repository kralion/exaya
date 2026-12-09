import { useBoleto } from "@/shared/api/boletos/queries";

import { Divider } from "antd";
import { forwardRef, useEffect } from "react";
import styles from "@/styles/ticket.module.css";

const TravelTicketPrint = forwardRef<HTMLDivElement, { id: number }>(
  function TravelTicketPrint({ id }, ref) {
    const { data, refetch } = useBoleto(id);
    useEffect(() => {
      const fetchData = async () => {
        await refetch();
      };

      void fetchData();
    }, [id, refetch]);
    if (!id) {
      return null;
    }
    if (data?.response === null) {
      return null;
    }

    const pricewithIgv = 0;
    const total = data?.response?.precio ?? 0 + pricewithIgv;

    return (
      <div ref={ref} className={styles.ticket}>
        <header className={styles.header}>
          <div className={styles.center}>
            <h2 className={styles.company}>Expreso Ayacucho</h2>
            <img
              alt="Logo"
              src="https://img.icons8.com/?size=50&id=9351&format=png"
              className={styles.logo}
            />
            <p className={styles.muted}>RUC: 20605475427</p>
          </div>
          <div className={styles.address}>
            <p>939966539-938863193</p>
            <p>Jr. Angaraes Nro. 223 Int 002</p>
            <p>Junín - Huancayo - Huancayo</p>
          </div>
          <Divider className={styles.dividerTight} />
          <h3 className={styles.receipt}>
            Boleta de Venta Electrónica {data?.response?.codigo}
          </h3>
          <Divider className={styles.dividerTight} />
        </header>
        <Divider className={styles.divider} />
        <section className={styles.intro}>
          <span className={styles.mono}>SERVICIO DE TRANSPORTE DE PASAJEROS </span>
          <p className={styles.padRight}>
            Agencia : {data?.response?.usuario.sede.agencia_ubicacion}
          </p>
          <p>Telefonos : 91454845 - 94845845</p>
          <p>
            Pasajero : {data?.response?.pasajero_nombres}{" "}
            {data?.response?.pasajero_apellidos}
          </p>
          <p> DNI : {data?.response?.pasajero_dni}</p>
          <div className={styles.inline}>
            <span>RCEA N°: 20605475427 </span>
          </div>
        </section>
        <Divider className={styles.divider} />

        <div className={styles.details}>
          <section>
            <p>
              Fecha Salida:{" "}
              <span className={styles.mono}>
                {new Date(data?.response?.viaje.salida ?? 0).toLocaleDateString(
                  "es-PE",
                  {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                  }
                )}
              </span>
            </p>
            <p>
              Hora Salida :{" "}
              <span className={styles.monoCaps}>
                {new Date(data?.response?.viaje.salida ?? 0).toLocaleTimeString(
                  "es-PE",
                  {
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: true,
                  }
                )}
              </span>
            </p>
            <p>
              Origen :{" "}
              <span className={styles.monoCaps}>
                {data?.response?.viaje.ruta.ciudad_origen}
              </span>
            </p>
            <p>
              Destino :{" "}
              <span className={styles.monoCaps}>{data?.response?.destino}</span>
            </p>
            <p>
              Asiento : <span className={styles.mono}>{data?.response?.asiento}</span>
            </p>
          </section>
          <Divider className={styles.divider} />
          <section className={styles.row}>
            <div className={styles.rowLabels}>
              <span>OP.NO Gravada</span>
              <span>IGV</span>
              <span>Importe Total</span>
              <span>Metodo Pago : {data?.response?.metodo_pago}</span>
            </div>
            <div className={styles.rowValues}>
              <span>S/. {data?.response?.precio.toFixed(2)}</span>
              <span>S/. {pricewithIgv.toFixed(2)}</span>
              <span className={styles.semibold}>S/. {total.toFixed(2)}</span>
            </div>
          </section>
          <Divider className={styles.divider} />
          <section className={styles.stackCenter}>
            <span>Representacion del Comprobante Electrónico</span>
            <span>Autorizacion Nro. 0340050004781/SUNAT</span>
            <span>Consulta en sfe.bizlinks.com.pe</span>
          </section>
          <Divider className={styles.divider} />
          <div className={styles.stackLeft}>
            <span>
              Fecha y Hora Emisión:{" "}
              {new Date(data?.response?.fecha_registro ?? 0).toLocaleString(
                "es-PE",
                {
                  day: "2-digit",
                  month: "2-digit",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                  hour12: false,
                }
              )}
            </span>
            <span>
              Usuario: {data?.response?.usuario?.nombres} | Operacion: Venta
            </span>
          </div>
          <Divider className={styles.divider} />
          <div className={styles.termsBlock}>
            <p className={styles.termsTitle}>Términos y Condiciones</p>

            <p>
              Al utilizar este boleto, usted acepta los siguientes términos y
              condiciones:
            </p>
            <ul className={styles.termsList}>
              <li>
                El pasajero debe llegar al terminal al menos 1 hora antes de la
                salida y para postergaciones comunicar 6 horas antes.
              </li>
              <li>
                La empresa no se responsabiliza por la pérdida de equipaje.
              </li>
              <li>
                El pasajero viaja amparado por el seguro obligatorio accidentes
                de tránsito | SOAT-RIMAC Seguros Reaseguros.
              </li>
              <li>
                El pasajero es responsable de todos los recursos brindados al
                momento de la compra del boleto.
              </li>
            </ul>
          </div>
        </div>
        <Divider dashed className={`page-break ${styles.divider}`} />
        <footer className={styles.footer}>
          <div className={styles.footerInner}>
            <div className={styles.footerTop}>
              <div>
                <p className={styles.medium}>Fecha de Embarque</p>
                <h1 className={styles.footerNumber}>
                  {new Date(
                    data?.response?.viaje.salida ?? 0
                  ).toLocaleDateString("es-PE", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                  })}
                </h1>
              </div>
            </div>
            <Divider className={styles.divider} />
            <p>
              <span>Pasajero : </span>
              <span className={styles.capitalize}>
                {data?.response?.pasajero_nombres}{" "}
                {data?.response?.pasajero_apellidos}
              </span>
            </p>
            <p>
              <span>Destino : </span>
              <span className={styles.capitalize}>{data?.response?.destino}</span>
            </p>
            <p>
              <span>Asiento : </span>
              <span className={styles.capitalize}>{data?.response?.asiento}</span>
            </p>
          </div>
          <p>
            <span>Codigo : </span>
            <span className={styles.capitalize}>{data?.response?.codigo}</span>
          </p>
          <Divider className={styles.divider} />
          <div>
            <section className={styles.row}>
              <span>Importe Total</span>
              <span className={styles.footerTotal}>S/. {total.toFixed(2)}</span>
            </section>
          </div>
        </footer>
      </div>
    );
  }
);

export default TravelTicketPrint;
