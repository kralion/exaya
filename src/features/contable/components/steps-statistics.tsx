import { Steps, Typography } from "antd";
import { useCallback, useEffect, useState } from "react";
import { FileTextOutlined, InboxOutlined, AppstoreOutlined, ReloadOutlined } from "@ant-design/icons";
import styles from "./steps-statistics.module.css";

const { Text } = Typography;

export function EstadisticasNumericas({
  totalBoletosVendidos,
  totalEncomiendasRegistradas,
}: {
  totalBoletosVendidos: number;
  totalEncomiendasRegistradas: number;
}) {
  const [current, setCurrent] = useState(0);

  const handleChangeStep = useCallback(() => {
    setTimeout(() => {
      if (current < 3) {
        setCurrent(current + 1);
      }
    }, 1000);
  }, [current]);

  useEffect(() => {
    handleChangeStep();
  }, [handleChangeStep]);

  return (
    <Steps
      className={styles.steps}
      current={current}
      onChange={handleChangeStep}
      items={[
        {
          title: "Monto Total",
          icon: <ReloadOutlined className={`${styles.icon} ${styles.spin}`} />,
          description: (
            <Text>
              Incluido el % de <Text strong>IGV</Text>
            </Text>
          ),
        },
        {
          title: "Asientos",
          icon: <AppstoreOutlined className={styles.icon} />,
          description: (
            <Text>
              <Text strong>{totalBoletosVendidos}</Text> vendido(s)
            </Text>
          ),
        },
        {
          title: "Registradas",
          icon: <InboxOutlined className={styles.icon} />,
          description: (
            <Text>
              <Text strong>{totalEncomiendasRegistradas}</Text> encomiendas
            </Text>
          ),
        },
        {
          title: "Sumatoria",
          icon: <FileTextOutlined className={styles.icon} />,
          description: "Contabilizado al total",
        },
      ]}
    />
  );
}
