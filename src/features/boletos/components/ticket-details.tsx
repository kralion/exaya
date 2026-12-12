import { useBoleto } from "@/shared/api/boletos/queries";

import { Descriptions, Tag, Typography } from "antd";
import { useEffect } from "react";
import styles from "./ticket-details.module.css";

const { Title } = Typography;

export const TravelTicketDetails = ({ id }: { id: number }) => {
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
  const salida = new Date(boleto.viaje.salida ?? 0);

  return (
    <Descriptions
      title={<Title level={5}>Detalle del boleto</Title>}
      column={1}
      size="middle"
      bordered
      className={styles.details}
    >
      <Descriptions.Item label="Código">{boleto.codigo}</Descriptions.Item>
      <Descriptions.Item label="Asiento">{boleto.asiento}</Descriptions.Item>
      <Descriptions.Item label="Pasajero">
        {boleto.pasajero_nombres} {boleto.pasajero_apellidos}
      </Descriptions.Item>
      <Descriptions.Item label="DNI">{boleto.pasajero_dni}</Descriptions.Item>
      <Descriptions.Item label="Correo">
        {boleto.pasajero_email ?? "—"}
      </Descriptions.Item>
      <Descriptions.Item label="Celular">
        {boleto.pasajero_telefono ?? "—"}
      </Descriptions.Item>
      <Descriptions.Item label="Ruta">
        {boleto.viaje.ruta.ciudad_origen} → {boleto.destino}
      </Descriptions.Item>
      <Descriptions.Item label="Fecha salida">
        {salida.toLocaleDateString("es-PE", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        })}
      </Descriptions.Item>
      <Descriptions.Item label="Hora salida">
        {salida.toLocaleTimeString("es-PE", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        })}
      </Descriptions.Item>
      <Descriptions.Item label="Método de pago">{boleto.metodo_pago}</Descriptions.Item>
      <Descriptions.Item label="Estado">
        <Tag color={boleto.estado === "PAGADO" ? "success" : "warning"}>
          {boleto.estado}
        </Tag>
      </Descriptions.Item>
      <Descriptions.Item label="Importe total">
        S/. {boleto.precio.toFixed(2)}
      </Descriptions.Item>
    </Descriptions>
  );
};
