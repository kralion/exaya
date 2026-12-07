import { WhatsAppOutlined } from "@ant-design/icons";
import { Button, Modal, Typography } from "antd";
import { useState } from "react";

const { Paragraph } = Typography;

export function PricingModal({ label = "Adquirir" }: { label?: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button type="primary" block onClick={() => setOpen(true)}>
        {label}
      </Button>

      <Modal
        centered
        open={open}
        title="Adquisición de plan"
        onCancel={() => setOpen(false)}
        footer={[
          <Button key="close" onClick={() => setOpen(false)}>
            Cerrar
          </Button>,
          <Button
            key="whatsapp"
            type="primary"
            icon={<WhatsAppOutlined />}
            href="https://wa.me/+51914019629?text=Quiero%20saber%20más%20sobre%20el%20plan"
            target="_blank"
            rel="noopener noreferrer"
          >
            Negociar
          </Button>,
        ]}
      >
        <Paragraph style={{ margin: 0 }}>
          Habla con nosotros para poder adecuar tu plan y tener un acuerdo
          Cliente-Proveedor que se ajuste a tus necesidades.
        </Paragraph>
      </Modal>
    </>
  );
}
