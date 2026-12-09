import { useConductoresPorViaje } from "@/shared/api/bus-conductor/queries";
import { useViajeCompleto } from "@/shared/api/viajes/queries";

import { useMessageStore } from "@/stores/message-store";
import {
  Avatar,
  Button,
  Drawer,
  List,
  Progress,
  Space,
  Typography,
} from "antd";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { useEffect, useState } from "react";
import { DownloadOutlined } from "@ant-design/icons";
import { EncomiendasManifiestoTable } from "./encomiendas-table";
import { PasajerosManifiestoTable } from "./pasajeros-table";
import styles from "./manifiesto.module.css";
const { Title, Text } = Typography;
type TConductor = {
  id: string;
  conductorDni: string;
  nombres: string;
  apellidos: string;
  foto: string;
  numeroLicencia: string;
};
type TEncomienda = {
  id: string;
  remitenteDni: string;
  destinatarioDni: string;
  descripcion: string;
  fechaEnvio: string;
};
type TPasajero = {
  id: string;
  pasajeroDni: string;
  pasajeroNombres: string;
  pasajeroApellidos: string;
  asiento: number;
  precio: number;
};
export function Manifiesto({ viajeId }: { viajeId: string }) {
  const [open, setOpen] = useState(false);
  const openMessage = useMessageStore((state) => state.openMessage);
  const { data: conductores, isLoading } = useConductoresPorViaje(viajeId);
  const { data: viajeCurrent } = useViajeCompleto(viajeId, { enabled: open });

  const [print, setPrint] = useState(false);

  const showDrawer = () => {
    setOpen(true);
  };

  const onClose = () => {
    setOpen(false);
  };
  let percent = 0;
  if (
    viajeCurrent?.response?.boletos &&
    viajeCurrent?.response?.bus?.asientos
  ) {
    const pagadoBoletosCount = viajeCurrent.response.boletos.filter(
      (b: { estado: string }) => b.estado === "PAGADO"
    ).length;
    const totalAsientosCount = viajeCurrent.response.bus.asientos;
    percent = (pagadoBoletosCount / totalAsientosCount) * 100;
  }
  const viajeStatus = viajeCurrent?.response?.estado;
  function handlePrint() {
    setPrint(true);
    openMessage({
      content: "Documento generado con éxito",
      type: "success",
    });
    setTimeout(() => {
      setPrint(false);
    }, 2000);
  }
  return (
    <>
      <Typography onClick={showDrawer}>Manifiesto</Typography>

      <Drawer
        closeIcon={false}
        title={
          <div className={styles.titleRow}>
            <Space className={styles.titleStack}>
              <Text className={styles.bold}>
                {viajeCurrent?.response?.ruta?.ciudadOrigen} -{" "}
                {viajeCurrent?.response?.ruta?.ciudadDestino}
              </Text>
              <Text type="secondary">
                {new Date(
                  viajeCurrent?.response?.salida ?? 0
                ).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </Text>
            </Space>

            <Button
              type="primary"
              title="Descargar PDF"
              icon={<DownloadOutlined />}
              onClick={handlePrint}
            >
              Descargar
            </Button>
            {print && <TablesToPrint viajeId={viajeId} />}
          </div>
        }
        placement="right"
        onClose={onClose}
        open={open}
        size="large"
      >
        <Space direction="vertical" className={styles.sectionGap}>
          <Progress
            status={
              viajeStatus === "DISPONIBLE"
                ? "active"
                : viajeStatus === "CANCELADO"
                ? "exception"
                : "success"
            }
            percent={parseFloat(percent.toFixed(2))}
            size={[680, 10]}
          />
          <List
            dataSource={conductores?.response}
            bordered
            header={<Title level={5}>Conductores</Title>}
            loading={isLoading}
            renderItem={(conductor: TConductor) => (
              <List.Item
                key={conductor.id}
                actions={[
                  <a
                    href="https://www.sutran.gob.pe/informacion-del-conductor-y-bus-de-tu-viaje/"
                    target="_blank"
                    rel="noreferrer"
                    key={`a-${conductor.id}`}
                  >
                    Ver Informacion
                  </a>,
                ]}
              >
                <List.Item.Meta
                  avatar={
                    <Avatar
                      size={48}
                      src={conductor.foto}
                    />
                  }
                  title={`${conductor.nombres} ${conductor.apellidos}`}
                  description={`N° Licencia : ${conductor.numeroLicencia}`}
                />
              </List.Item>
            )}
          />
          <Space direction="vertical" className={styles.fullStack}>
            <Title className={styles.sectionTitle} level={5}>
              Pasajeros
            </Title>
            <PasajerosManifiestoTable viajeId={viajeId} />
          </Space>
          <Space direction="vertical" className={styles.fullStack}>
            <Title className={styles.sectionTitle} level={5}>
              Encomiendas
            </Title>
            <EncomiendasManifiestoTable viajeId={viajeId} />
          </Space>
        </Space>
      </Drawer>
    </>
  );
}

const TablesToPrint = ({ viajeId }: { viajeId: string }) => {
  (jsPDF as any).autoTableSetDefaults({
    headStyles: { fillColor: [250, 173, 20] },
  });
  const { data: viaje } = useViajeCompleto(viajeId);
  const viajeInfo = `Origen: ${
    viaje?.response?.ruta?.ciudadOrigen ?? ""
  }\nDestino: ${viaje?.response?.ruta?.ciudadDestino ?? ""}
  \nFecha: ${
    viaje?.response?.salida
      ? new Date(viaje?.response?.salida).toLocaleDateString()
      : ""
  }\nHora: ${
    viaje?.response?.salida
      ? new Date(viaje?.response?.salida).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })
      : ""
  }`;

  useEffect(() => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("MANIFIESTO DEL VIAJE", 14, 20);
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(viajeInfo, 14, 30);
    doc.setFontSize(14);
    doc.setTextColor(0);
    doc.text("CONDUCTORES", 14, 60);
    autoTable(doc, {
      startY: 65,
      columns: [
        { dataKey: "conductorDni", header: "DNI" },
        { dataKey: "nombres", header: "Nombres" },
        { dataKey: "apellidos", header: "Apellidos" },
        { dataKey: "numeroLicencia", header: "Numero de Licencia" },
      ],
      body: viaje?.response?.conductores.map((conductor: TConductor) => ({
        conductorDni: conductor.conductorDni,
        nombres: conductor.nombres,
        apellidos: conductor.apellidos,
        numeroLicencia: conductor.numeroLicencia,
      })),
    });

    const finalY1 = (doc as any).lastAutoTable.finalY as number;
    doc.setFontSize(14);
    doc.text("PASAJEROS", 14, finalY1 + 15);

    autoTable(doc, {
      startY: finalY1 + 20,
      columns: [
        { dataKey: "pasajeroDni", header: "DNI" },
        { dataKey: "pasajeroNombres", header: "Nombres" },
        { dataKey: "pasajeroApellidos", header: "Apellidos" },
        { dataKey: "asiento", header: "Asiento" },
      ],
      body: viaje?.response?.boletos
        .filter((b: { estado: string }) => b.estado === "PAGADO")
        .map((pasajero: TPasajero) => ({
          pasajeroDni: pasajero.pasajeroDni,
          pasajeroNombres: pasajero.pasajeroNombres,
          pasajeroApellidos: pasajero.pasajeroApellidos,
          asiento: pasajero.asiento,
        })),
    });

    const finalY2 = (doc as any).lastAutoTable.finalY as number;
    doc.setFontSize(14);
    doc.text("ENCOMIENDAS", 14, finalY2 + 15);
    autoTable(doc, {
      startY: finalY2 + 20,
      columns: [
        { dataKey: "remitenteDni", header: "DNI Remitente" },
        { dataKey: "destinatarioDni", header: "DNI Destinatario" },
        { dataKey: "descripcion", header: "Descripcion" },
        { dataKey: "fechaEnvio", header: "Fecha Envio" },
      ],
      body: viaje?.response?.encomiendas.map((encomienda: TEncomienda) => ({
        remitenteDni: encomienda.remitenteDni,
        destinatarioDni: encomienda.destinatarioDni,
        descripcion: encomienda.descripcion,
        fechaEnvio: new Date(encomienda.fechaEnvio).toLocaleDateString(),
      })),
    });

    const finalY3 = (doc as any).lastAutoTable.finalY as number;
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(
      `Asientos ocupados: ${
        viaje?.response?.boletos.filter(
          (b: { estado: string }) => b.estado === "PAGADO"
        ).length ?? 0
      }`,
      14,
      finalY3 + 20
    );
    doc.text(
      `Encomiendas Registradas: ${viaje?.response?.encomiendas.length ?? 0}`,
      14,
      finalY3 + 25
    );

    doc.save("manifiesto.pdf");
  }, [viaje?.response, viajeInfo]);

  return null;
};

export default TablesToPrint;
