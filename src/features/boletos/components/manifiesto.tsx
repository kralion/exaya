import { useConductoresPorViaje } from "@/shared/api/bus-conductor/queries";
import {
  useMarcarCancelado,
  useMarcarCompletado,
  useMarcarSalidaReal,
  useViajeCompleto,
} from "@/shared/api/viajes/queries";
import { useDescargarReporte } from "@/shared/api/exportes/queries";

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
import { FileExcelOutlined, FilePdfOutlined } from "@ant-design/icons";
import { useState } from "react";
import dayjs from "dayjs";
import { EncomiendasManifiestoTable } from "./encomiendas-table";
import { PasajerosManifiestoTable } from "./pasajeros-table";
import { GastosViaje } from "./gastos-viaje-modal";
import styles from "./manifiesto.module.css";
const { Title, Text } = Typography;
type TConductor = {
  id: number;
  conductor_dni: string;
  nombres: string;
  apellidos: string;
  foto: string | null;
  numero_licencia: string;
};
export function Manifiesto({ viajeId }: { viajeId: number }) {
  const [open, setOpen] = useState(false);
  const openMessage = useMessageStore((state) => state.openMessage);
  const { data: conductores, isLoading } = useConductoresPorViaje(viajeId);
  const { data: viajeCurrent } = useViajeCompleto(viajeId, { enabled: open });
  const descargar = useDescargarReporte();
  const marcarSalidaRealMutation = useMarcarSalidaReal();
  const marcarCompletadoMutation = useMarcarCompletado();
  const marcarCanceladoMutation = useMarcarCancelado();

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

  // Sin onError por llamada: el mutation ya muestra el mensaje de error.
  const descargarManifiesto = (formato: "pdf" | "xlsx") => {
    descargar.mutate({ tipo: "manifiesto", formato, viajeId });
  };

  const descargarBoletos = (formato: "pdf" | "xlsx") => {
    descargar.mutate({ tipo: "boletos", formato, viajeId });
  };

  const viaje = viajeCurrent?.response;

  const handleSalidaReal = (salidaReal: Date | null) => {
    if (!viaje) return;
    const yaRegistrada = Boolean(viaje.salida_real);

    marcarSalidaRealMutation.mutate(
      { id: viajeId, salidaReal },
      {
        onSuccess: () => {
          openMessage({
            content: !salidaReal
              ? "Salida real eliminada"
              : yaRegistrada
              ? "Salida real corregida"
              : "Salida real registrada",
            duration: 3,
            type: "success",
          });
        },
        onError: (error: unknown) => {
          openMessage({
            content: error instanceof Error ? error.message : "Error al registrar salida",
            type: "error",
            duration: 3,
          });
        },
      }
    );
  };

  const handleCompletado = (completadoAt: Date | null) => {
    if (!viaje) return;
    if (completadoAt && viaje.estado === "CANCELADO") {
      openMessage({
        content: "No se puede completar un viaje cancelado",
        duration: 3,
        type: "error",
      });
      return;
    }
    if (completadoAt && !viaje.salida_real) {
      openMessage({
        content: "Primero registra la salida real",
        duration: 3,
        type: "error",
      });
      return;
    }
    const yaCompletado = Boolean(viaje.completado_at);

    marcarCompletadoMutation.mutate(
      { id: viajeId, completadoAt },
      {
        onSuccess: () => {
          openMessage({
            content: !completadoAt
              ? "Finalización eliminada"
              : yaCompletado
              ? "Finalización corregida"
              : "Viaje marcado como completado",
            duration: 3,
            type: "success",
          });
        },
        onError: (error: unknown) => {
          openMessage({
            content: error instanceof Error ? error.message : "Error al completar viaje",
            type: "error",
            duration: 3,
          });
        },
      }
    );
  };

  const handleCancelar = () => {
    if (!viaje) return;
    const estaCancelado = viaje.estado === "CANCELADO";
    const nuevoEstado = estaCancelado ? "DISPONIBLE" : "CANCELADO";

    marcarCanceladoMutation.mutate(
      { id: viajeId, estado: nuevoEstado },
      {
        onSuccess: () => {
          openMessage({
            content: estaCancelado ? "Viaje reactivado" : "Viaje cancelado",
            duration: 3,
            type: "success",
          });
        },
        onError: (error: unknown) => {
          openMessage({
            content: error instanceof Error ? error.message : "Error al cambiar estado",
            type: "error",
            duration: 3,
          });
        },
      }
    );
  };

  // En un viaje cancelado, salida/completado quedan deshabilitados, pero
  // reactivar sigue disponible (cancelar es reversible).
  const esCancelado = viaje?.estado === "CANCELADO";

  return (
    <>
      <Typography onClick={showDrawer}>Manifiesto</Typography>

      <Drawer
        closeIcon={false}
        title={
          <div className={styles.titleRow}>
            <Space className={styles.titleStack}>
              <Text className={styles.bold}>
                {viajeCurrent?.response?.ruta?.ciudad_origen} -{" "}
                {viajeCurrent?.response?.ruta?.ciudad_destino}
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

          <Space wrap>
            <Button
              type="primary"
              icon={<FilePdfOutlined />}
              loading={descargar.isLoading}
              disabled={descargar.isLoading}
              onClick={() => descargarManifiesto("pdf")}
            >
              Manifiesto PDF
            </Button>
            <Button
              icon={<FileExcelOutlined />}
              loading={descargar.isLoading}
              disabled={descargar.isLoading}
              onClick={() => descargarManifiesto("xlsx")}
            >
              Manifiesto Excel
            </Button>
            <Button
              icon={<FilePdfOutlined />}
              loading={descargar.isLoading}
              disabled={descargar.isLoading}
              onClick={() => descargarBoletos("pdf")}
            >
              Boletos PDF
            </Button>
            <Button
              icon={<FileExcelOutlined />}
              loading={descargar.isLoading}
              disabled={descargar.isLoading}
              onClick={() => descargarBoletos("xlsx")}
            >
              Boletos Excel
            </Button>
          </Space>

          {viaje && (
            <Space direction="vertical" className={styles.fullStack}>
              <Space className={styles.controlRow} wrap>
                <Button
                  disabled={esCancelado}
                  loading={marcarSalidaRealMutation.isLoading}
                  onClick={() => handleSalidaReal(new Date())}
                >
                  {viaje.salida_real
                    ? "Corregir salida real"
                    : "Registrar salida real"}
                </Button>
                {viaje.salida_real && (
                  <Button
                    disabled={esCancelado || Boolean(viaje.completado_at)}
                    loading={marcarSalidaRealMutation.isLoading}
                    onClick={() => handleSalidaReal(null)}
                  >
                    Deshacer salida real
                  </Button>
                )}
                <Button
                  disabled={esCancelado || !viaje.salida_real}
                  loading={marcarCompletadoMutation.isLoading}
                  onClick={() => handleCompletado(new Date())}
                >
                  {viaje.completado_at
                    ? "Corregir finalización"
                    : "Marcar completado"}
                </Button>
                {viaje.completado_at && (
                  <Button
                    disabled={esCancelado}
                    loading={marcarCompletadoMutation.isLoading}
                    onClick={() => handleCompletado(null)}
                  >
                    Deshacer finalización
                  </Button>
                )}
                <Button
                  loading={marcarCanceladoMutation.isLoading}
                  danger={!esCancelado}
                  onClick={handleCancelar}
                >
                  {esCancelado ? "Reactivar viaje" : "Cancelar viaje"}
                </Button>
              </Space>
              {(viaje.salida_real || viaje.completado_at) && (
                <Text type="secondary">
                  {viaje.salida_real &&
                    `Salida real: ${dayjs(viaje.salida_real).format(
                      "DD/MM/YYYY HH:mm"
                    )}`}
                  {viaje.salida_real && viaje.completado_at ? " · " : ""}
                  {viaje.completado_at &&
                    `Finalización: ${dayjs(viaje.completado_at).format(
                      "DD/MM/YYYY HH:mm"
                    )}`}
                </Text>
              )}
            </Space>
          )}

          <GastosViaje viajeId={viajeId} />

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
                  description={`N° Licencia : ${conductor.numero_licencia}`}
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

export default Manifiesto;
