import { useBoleto } from "@/shared/api/boletos/queries";

import { Divider, Typography } from "antd";
import { forwardRef, useEffect } from "react";
import styles from "@/styles/ticket.module.css";

const { Title } = Typography;

const TravelTicketPrint = forwardRef<HTMLDivElement, { id: number }>(
  function TravelTicketPrint({ id }, ref) {
    const { data, refetch } = useBoleto(id);
    useEffect(() => {
      void refetch();
    }, [id, refetch]);
    if (!id) {
      return null;
    }
    if (!data || data.response === null) {
      return null;
    }

    const boleto = data.response;
    const pricewithIgv = 0;
    const total = boleto.precio + pricewithIgv;
    const salida = new Date(boleto.viaje.salida ?? 0);
    const fechaRegistro = new Date(boleto.fecha_registro ?? 0);

    const fmtDate = (d: Date) =>
      d.toLocaleDateString("es-PE", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    const fmtTime = (d: Date) =>
      d.toLocaleTimeString("es-PE", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });

    return (
      <div ref={ref} className={styles.ticket}>
        {/* ============ PAGE 1 : Comprobante completo ============ */}
        <div className={styles.page}>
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
              Boleta de Venta Electrónica {boleto.codigo}
            </h3>
            <Divider className={styles.dividerTight} />
          </header>

          <section className={styles.intro}>
            <span className={styles.mono}>SERVICIO DE TRANSPORTE DE PASAJEROS</span>
            <p className={styles.padRight}>
              Agencia : {boleto.usuario.sede.agencia_ubicacion}
            </p>
            <p>Telefonos : 91454845 - 94845845</p>
            <p>
              Pasajero : {boleto.pasajero_nombres} {boleto.pasajero_apellidos}
            </p>
            <p>DNI : {boleto.pasajero_dni}</p>
            <div className={styles.inline}>
              <span>RCEA N°: 20605475427 </span>
            </div>
          </section>

          <section className={styles.section}>
            <div className={styles.sectionTitle}>DATOS DEL VIAJE</div>
            <p>
              Fecha Salida:{" "}
              <span className={styles.mono}>{fmtDate(salida)}</span>
            </p>
            <p>
              Hora Salida :{" "}
              <span className={styles.monoCaps}>{fmtTime(salida)}</span>
            </p>
            <p>
              Origen :{" "}
              <span className={styles.monoCaps}>
                {boleto.viaje.ruta.ciudad_origen}
              </span>
            </p>
            <p>
              Destino :{" "}
              <span className={styles.monoCaps}>{boleto.destino}</span>
            </p>
            <p>
              Asiento : <span className={styles.mono}>{boleto.asiento}</span>
            </p>
          </section>

          <section className={styles.section}>
            <div className={styles.sectionTitle}>IMPORTE</div>
            <div className={styles.row}>
              <div className={styles.rowLabels}>
                <span>OP.NO Gravada</span>
                <span>IGV</span>
                <span>Importe Total</span>
                <span>Metodo Pago : {boleto.metodo_pago}</span>
              </div>
              <div className={styles.rowValues}>
                <span>S/. {boleto.precio.toFixed(2)}</span>
                <span>S/. {pricewithIgv.toFixed(2)}</span>
                <span className={styles.semibold}>S/. {total.toFixed(2)}</span>
              </div>
            </div>
          </section>

          <section className={styles.section}>
            <span>REPRESENTACION DEL COMPROBANTE ELECTRÓNICO</span>
            <span>Autorizacion Nro. 0340050004781/SUNAT</span>
            <span>Consulta en sfe.bizlinks.com.pe</span>
          </section>

          <section className={styles.section}>
            <span>
              Fecha y Hora Emisión:{" "}
              {fechaRegistro.toLocaleString("es-PE", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: false,
              })}
            </span>
            <span>
              Usuario: {boleto.usuario?.nombres} | Operacion: Venta
            </span>
          </section>

          <section className={styles.section}>
            <p className={styles.termsTitle}>Términos y Condiciones</p>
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
          </section>
        </div>

        <div className={styles.pageBreak} />

        {/* ============ PAGE 2 : Boleto de control físico (corto) ============ */}
        <div className={styles.pageShort}>
          <header className={styles.shortHeader}>
            <h2 className={styles.shortCompany}>Expreso Ayacucho</h2>
            <p className={styles.shortSub}>Boleto de Abordaje / Control Físico</p>
            <p className={styles.shortCode}>
              Código: <span className={styles.shortCodeValue}>{boleto.codigo}</span>
            </p>
          </header>

          <section className={styles.shortSection}>
            <div className={styles.shortRow}>
              <span className={styles.shortLabel}>Asiento</span>
              <span className={styles.shortValue}>{boleto.asiento}</span>
            </div>
            <div className={styles.shortRow}>
              <span className={styles.shortLabel}>Pasajero</span>
              <span className={styles.shortValue}>
                {boleto.pasajero_nombres} {boleto.pasajero_apellidos}
              </span>
            </div>
            <div className={styles.shortRow}>
              <span className={styles.shortLabel}>DNI</span>
              <span className={styles.shortValue}>{boleto.pasajero_dni}</span>
            </div>
            <div className={styles.shortRow}>
              <span className={styles.shortLabel}>Ruta</span>
              <span className={styles.shortValue}>
                {boleto.viaje.ruta.ciudad_origen} → {boleto.destino}
              </span>
            </div>
            <div className={styles.shortRow}>
              <span className={styles.shortLabel}>Salida</span>
              <span className={styles.shortValue}>
                {fmtDate(salida)} {fmtTime(salida)}
              </span>
            </div>
            <div className={styles.shortRow}>
              <span className={styles.shortLabel}>Importe</span>
              <span className={styles.shortValue}>
                S/. {total.toFixed(2)}
              </span>
            </div>
            <div className={styles.shortRow}>
              <span className={styles.shortLabel}>Estado</span>
              <span className={styles.shortTag}>{boleto.estado}</span>
            </div>
          </section>
        </div>
      </div>
    );
  }
);

export default TravelTicketPrint;
