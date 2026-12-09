import { useEncomienda } from "@/shared/api/encomiendas/queries";

import { Divider, Tag } from "antd";
import { forwardRef } from "react";
import styles from "@/styles/ticket.module.css";

const ParcelTicketPrint = forwardRef<HTMLDivElement, { id: number }>(
  function TravelTicketPrint({ id }, ref) {
    const { data } = useEncomienda(id);
    if (!id) {
      return null;
    }
    if (data?.response === null) {
      return null;
    }

    const pricewithIgv = 0;
    const total = data?.response?.precio ?? 0 + pricewithIgv;

    return (
      <div ref={ref} className={styles.printable}>
        <header className={styles.parcelHeader}>
          <div className={styles.center}>
            <img
              alt="Logo"
              src="https://img.icons8.com/?size=50&id=9351&format=png"
            />
            <div className={styles.center}>
              <h2 className={styles.parcelTitle}>Expreso Ayacucho</h2>

              <h4 className={styles.xs}>RUC: 20605475427</h4>
              <h4 className={styles.xs}>
                Jr. Angaraes Nro. 223 Int 002 Sec. Huancayo Sec 15(Esquina de
                Ancash y Angaraes) Junín - Huancayo - Huancayo
              </h4>
            </div>
            <span className={styles.identifier}>
              Identificador {data?.response?.serie} - 000
              {data?.response?.numero}
            </span>
          </div>
        </header>
        <Divider className={styles.divider} />
        <div className={styles.body}>
          <p>
            <span>Remitente : </span>
            <span className={styles.monoCapitalize}>
              {data?.response?.remitente_nombres}{" "}
              {data?.response?.remitente_apellidos}
            </span>
          </p>
          <p>
            <span>Destinatario : </span>
            <span className={styles.monoCapitalize}>
              {data?.response?.destinatario_nombres}{" "}
              {data?.response?.destinatario_apellidos}
            </span>
          </p>
          <p>
            <span>Destino : </span>
            <span>
              {data?.response?.destino === "Huanta"
                ? "Huanta - Agencia Jr. Gervacio Santillana 712"
                : data?.response?.destino === "Ayacucho"
                ? "Ayacucho - TERRAPUERTO LIBERTADORES DE AMERICA CAUTER 27"
                : "Huancayo - Agencia Jr. Angaraes Nro. 223"}
            </span>
          </p>
          <p>
            <span>Descripción : </span>
            <span>{data?.response?.descripcion}</span>
          </p>
          {data?.response?.factura && (
            <p>
              <span>Razón Social : </span>
              <span>{data?.response?.razon_social}</span>
            </p>
          )}
          {data?.response?.factura && (
            <p>
              <span>RUC : </span>
              <span>{data?.response?.ruc}</span>
            </p>
          )}
          <p>
            <span>Codigo de Rastreo : </span>
            <span className={styles.mono}>{data?.response?.codigo_rastreo}</span>
          </p>

          <Divider className={styles.divider} />
          <section className={styles.row}>
            <div className={styles.stackLeft}>
              <span>OP.NO Gravada</span>
              <span>IGV</span>
              <span>Importe Total</span>
            </div>
            <div className={styles.rowValues}>
              <span>S/. {data?.response?.precio.toFixed(2)}</span>
              <span>S/. {pricewithIgv.toFixed(2)}</span>
              <span className={styles.semibold}>S/. {total.toFixed(2)}</span>
            </div>
          </section>
          <Divider className={styles.divider} />
          <span className={styles.xs}>
            Usuario: {data?.response?.usuario?.nombres} | Operacion: Venta
          </span>
          <Divider className={styles.divider} />

          <div className={styles.termsBlock}>
            <p className={styles.termsTitle}>Términos y Condiciones</p>

            <p>
              Al utilizar este boleto, usted acepta los siguientes términos y
              condiciones:
            </p>
            <ul className={styles.termsList}>
              <li>El boleto no es reembolsable ni transferible.</li>
              <li>
                El unico ha recoger la encomienda es el destinatario con su DNI
                y no se aceptan terceros.
              </li>
              <li>
                La empresa se reserva el derecho de denegar el embarque por
                cualquier motivo.
              </li>
              <li>
                El pasajero es responsable de todos los impuestos y tasas
                aplicables.
              </li>
              <li>
                La encomienda puede permanecer en la agencia un máximo de 10
                días calendario.
              </li>
            </ul>
            <p className={styles.termsNote}>
              Para rastrear su encomienda, scanee el código QR e ingrese su
              codigo de rastreo
            </p>
          </div>
        </div>
        <div className={styles.qrWrap}>
          <div className={styles.qrBox}>
            <img
              alt="Código QR"
              className={styles.qrImage}
              height="150"
              src="https://i.ibb.co/cY401Fy/frame.png"
              style={{
                aspectRatio: "150/150",
                objectFit: "cover",
              }}
              width="150"
            />
          </div>
        </div>

        <Divider dashed className={`page-break ${styles.divider}`} />
        <footer className={`${styles.footer} ${styles.footerSpaced}`}>
          <div className={styles.footerInner}>
            <div className={styles.footerTop}>
              <div>
                <p className={styles.medium}>Ticket de Seguimiento</p>
                <h1 className={styles.footerNumberLarge}>
                  {data?.response?.serie} - 000
                  {data?.response?.numero}
                </h1>
              </div>
              <Tag className={styles.statusTag}>
                {data?.response?.pagado ? "Pagado" : "Por Pagar"}
              </Tag>
            </div>
            <Divider className={styles.divider} />
            <p>
              <span>Remitente : </span>
              <span className={styles.capitalize}>
                {data?.response?.remitente_nombres}{" "}
                {data?.response?.remitente_apellidos}
              </span>
              <div></div>
            </p>
            <p>
              <span>Destinatario : </span>

              <span className={styles.capitalize}>
                {data?.response?.destinatario_nombres}{" "}
                {data?.response?.destinatario_apellidos}
              </span>
            </p>
            <p>
              <span>Descripción : </span>
              <span className={styles.bold}>{data?.response?.descripcion}</span>
            </p>
            {data?.response?.factura && (
              <p>
                <span>Razón Social : </span>
                <span>{data?.response?.razon_social}</span>
              </p>
            )}
          </div>
          <Divider />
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

export default ParcelTicketPrint;
