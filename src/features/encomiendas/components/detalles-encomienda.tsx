import { asAppError } from "@/lib/supabase/errors";
import {
  useEncomienda,
  useUpdateEstadoEncomienda,
} from "@/shared/api/encomiendas/queries";

import ParcelTicketPrint from "./parcel-ticket";
import { useMessageStore } from "@/stores/message-store";
import { Button, Modal, Popconfirm, Tag } from "antd";
import { useRef } from "react";
import { useReactToPrint } from "react-to-print";
import styles from "./detalles-encomienda.module.css";

type Props = {
  id: number | undefined;
  open: boolean;
  onClose: () => void;
};

export default function EncomiendaDetails({ id, open, onClose }: Props) {
  const openMessage = useMessageStore((state) => state.openMessage);
  const { mutate: statusMutation } = useUpdateEstadoEncomienda();
  const { data: encomienda } = useEncomienda(id!, { enabled: open });
  const ref = useRef(null);

  const handlePrint = useReactToPrint({
    documentTitle: `Boleto de Encomienda - Remitente ${
      encomienda?.response?.remitente_dni ?? ""
    }`,
    contentRef: ref,
    pageStyle: "@media print { .page-break { page-break-before: always; } }",
  });

  const handleOkStatusChange = () => {
    statusMutation(
      { id: id!, pagado: !encomienda?.response?.pagado },
      {
        onSuccess: (response) => {
          openMessage({
            content: response.message,
            type: "success",
            duration: 3,
          });
        },
        onError: (error: unknown) => {
          openMessage({
            content: asAppError(error).message,
            type: "error",
            duration: 3,
          });
        },
      }
    );
    onClose();
  };

  return (
    <Modal
      width={600}
      title={
        <div className={styles.titleRow}>
          <div className={styles.statusRow}>
            {encomienda?.response?.pagado === true ? "Pagado" : "Por pagar"}
            <Popconfirm
              title="¿Esto se cambiará a PAGADO"
              onConfirm={handleOkStatusChange}
              okText="Sí"
              cancelText="No"
            >
              <Tag
                className={`${styles.statusTag} ${
                  encomienda?.response?.pagado === true ? "" : styles.pulse
                }`}
                color={
                  encomienda?.response?.pagado === true
                    ? "green-inverse"
                    : "red-inverse"
                }
              >
                S/. {encomienda?.response?.precio}.00
              </Tag>
            </Popconfirm>
          </div>
          <Button
            type="primary"
            className={styles.printButton}
            onClick={handlePrint}
          >
            Imprimir
          </Button>
        </div>
      }
      open={open}
      centered
      onCancel={onClose}
      footer={null}
    >
      {encomienda?.response?.id && (
        <ParcelTicketPrint id={encomienda.response.id} ref={ref} />
      )}
    </Modal>
  );
}
