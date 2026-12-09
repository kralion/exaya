import { BoletosTable } from "./components/boletos-table";
import { ViajeForm } from "./components/viaje-form";
import { Button, DatePicker, Flex } from "antd";
import { PlusCircleOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import { useState } from "react";
import styles from "./index.module.css";

export { BoletosTable };
export { Manifiesto } from "./components/manifiesto";

/**
 * Vista única de la sección Boletos: los viajes del día son la entidad
 * principal. El viaje se crea y se edita acá, y cada fila resuelve el boleto
 * y la encomienda de ese viaje desde sus acciones.
 */
export function Boletos() {
  const [dayQuery, setDayQuery] = useState(dayjs());
  const [viajeIdToEdit, setViajeIdToEdit] = useState<number | undefined>(undefined);
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div className={styles.stack}>
      <Flex justify="space-between" align="center" gap={8}>
        <DatePicker
          value={dayQuery}
          onChange={(d) => d && setDayQuery(d)}
          format="DD/MM/YYYY"
        />
        <Button
          type="primary"
          icon={<PlusCircleOutlined />}
          onClick={() => {
            setViajeIdToEdit(undefined);
            setIsModalOpen(true);
          }}
        >
          Crear viaje
        </Button>
      </Flex>
      <BoletosTable
        dayQuery={dayQuery}
        setViajeIdToEdit={setViajeIdToEdit}
        setIsModalOpen={setIsModalOpen}
      />
      <ViajeForm
        idToEdit={viajeIdToEdit}
        setIdToEdit={setViajeIdToEdit}
        isModalOpen={isModalOpen}
        setIsModalOpen={setIsModalOpen}
      />
    </div>
  );
}
