import { useDescargarReporte } from "@/shared/api/exportes/queries";
import { solicitudPeriodo } from "@/shared/api/exportes/services";
import TableContable from "./components/table";
import { Button, DatePicker, Space, Typography } from "antd";
import { FileExcelOutlined, FilePdfOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import type { Dayjs } from "dayjs";
import { useState } from "react";
import styles from "./contable.module.css";
const { Title } = Typography;
const { RangePicker } = DatePicker;

/** Último mes completo (primero y último día del mes anterior al actual). */
function mesCompletoPasado(): [Dayjs, Dayjs] {
  const mesPasado = dayjs().subtract(1, "month");
  return [mesPasado.startOf("month"), mesPasado.endOf("month")];
}

export function Contable() {
  const [rango, setRango] = useState<[Dayjs, Dayjs] | null>(
    mesCompletoPasado()
  );
  const descargar = useDescargarReporte();

  const descargarFormato = (formato: "pdf" | "xlsx") => {
    if (!rango) return;
    const [desdeMes, hastaMes] = rango;
    if (!desdeMes || !hastaMes) return;
    // El picker es por mes: el rango descargado cubre meses completos.
    descargar.mutate(
      solicitudPeriodo(
        formato,
        desdeMes.startOf("month").format("YYYY-MM-DD"),
        hastaMes.endOf("month").format("YYYY-MM-DD")
      )
    );
  };

  return (
    <div className={styles.stack}>
      <Space direction="horizontal" size="middle" wrap>
        <Title level={5}>Cierre del Contador</Title>
        <RangePicker
          picker="month"
          value={rango}
          onChange={(values) => {
            const [desdeMes, hastaMes] = values ?? [];
            if (desdeMes && hastaMes) {
              setRango([desdeMes, hastaMes]);
            }
          }}
          format="YYYY-MM"
        />
        <Button
          icon={<FileExcelOutlined />}
          loading={descargar.isLoading}
          disabled={!rango || descargar.isLoading}
          onClick={() => descargarFormato("xlsx")}
        >
          Descargar Excel
        </Button>
        <Button
          icon={<FilePdfOutlined />}
          loading={descargar.isLoading}
          disabled={!rango || descargar.isLoading}
          onClick={() => descargarFormato("pdf")}
        >
          Descargar PDF
        </Button>
      </Space>
      <TableContable />
    </div>
  );
}
