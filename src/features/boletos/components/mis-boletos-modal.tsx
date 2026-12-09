import { useMisBoletos } from "@/shared/api/boletos/queries";
import { useViajePublico } from "@/shared/api/viajes/queries";

import { Modal, Space, Tag, Typography } from "antd";
import { useSession } from "@/hooks/use-session";
import { useState } from "react";
import { MisBoletosVendidosTable } from "./mis-pasajes-table";
import styles from "./mis-boletos-modal.module.css";
const { Title, Text } = Typography;

export const MisBoletos = ({ viajeId }: { viajeId: number }) => {
  const [open, setOpen] = useState(false);
  const { data: session } = useSession();
  const usuarioId = session?.user.id;
  const { data: misBoletos, isLoading } = useMisBoletos(
    viajeId,
    usuarioId ?? 0
  );
  const { data: viaje } = useViajePublico(viajeId, { enabled: open });

  return (
    <div>
      <Typography onClick={() => setOpen(true)}>Mis Boletos</Typography>
      <Modal
        title={
          <Space direction="vertical" className={styles.titleStack}>
            <Title level={4}>Mis Boletos Vendidos</Title>
            <Space className={styles.titleRow}>
              <Text className={styles.light}>
                {viaje?.response?.ruta.ciudad_origen} -{" "}
                {viaje?.response?.ruta.ciudad_destino}
              </Text>{" "}
              <Tag color="blue">
                {new Date(viaje?.response?.salida ?? 0).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </Tag>
            </Space>
          </Space>
        }
        centered
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        width={900}
      >
        <MisBoletosVendidosTable data={misBoletos} isLoading={isLoading} />
      </Modal>
    </div>
  );
};
