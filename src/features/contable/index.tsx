import { useDescargarReporte } from "@/shared/api/exportes/queries";
import { solicitudPeriodo } from "@/shared/api/exportes/services";
import TableContable from "./components/table";
import {
  Button,
  DatePicker,
  Modal,
  Radio,
  Space,
  Typography,
} from "antd";
import { DownloadOutlined } from "@ant-design/icons";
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
  const [modalAbierto, setModalAbierto] = useState(false);
  const [formatoSeleccionado, setFormatoSeleccionado] = useState<
    "pdf" | "xlsx" | null
  >(null);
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

  const abrirModal = () => {
    if (!rango) return;
    setModalAbierto(true);
  };

  const confirmarDescarga = () => {
    if (!formatoSeleccionado) return;
    descargarFormato(formatoSeleccionado);
    setModalAbierto(false);
    setFormatoSeleccionado(null);
  };

  return (
    <div className={styles.stack}>
      <Space direction="horizontal" size="middle" wrap>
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
          icon={<DownloadOutlined />}
          loading={descargar.isLoading}
          disabled={!rango || descargar.isLoading}
          onClick={abrirModal}
        >
          Descargar
        </Button>
      </Space>
      <Modal
        open={modalAbierto}
        title="Descargar reporte"
        okText="Descargar"
        cancelText="Cancelar"
        onCancel={() => {
          setModalAbierto(false);
          setFormatoSeleccionado(null);
        }}
        onOk={confirmarDescarga}
      >
        <Radio.Group
          value={formatoSeleccionado}
          onChange={(e) => setFormatoSeleccionado(e.target.value)}
          buttonStyle="solid"
        >
          <Radio.Button value="xlsx">Excel</Radio.Button>
          <Radio.Button value="pdf">PDF</Radio.Button>
        </Radio.Group>
      </Modal>
      <TableContable />
    </div>
  );
}
