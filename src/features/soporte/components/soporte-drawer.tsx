import {
  Button,
  Divider,
  Drawer,
  Form,
  Grid,
  Input,
  Space,
  Typography,
} from "antd";
import { CustomerServiceOutlined } from "@ant-design/icons";
import type React from "react";
import { useMessageStore } from "@/stores/message-store";
import styles from "./soporte-drawer.module.css";

const WHATSAPP_PHONE = "+51914019629";

const { Text } = Typography;

export function SoporteDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const screens = Grid.useBreakpoint();
  const [form] = Form.useForm();
  const openMessage = useMessageStore((state) => state.openMessage);

  const handleFinish = (values: Record<string, string>) => {
    const text = [
      `Hola, necesito soporte técnico.`,
      ``,
      `Nombre: ${values.nombre}`,
      `Email: ${values.email ?? "No indicado"}`,
      `Asunto: ${values.asunto}`,
      ``,
      `Mensaje:`,
      `${values.mensaje}`,
    ]
      .join("\n")
      .trim();

    const url = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(
      text
    )}`;
    window.open(url, "_blank");
    form.resetFields();
    onClose();
    openMessage({
      type: "success",
      content: "Mensaje listo para enviar por WhatsApp",
      duration: 3,
    });
  };

  return (
    <Drawer
      placement="right"
      open={open}
      onClose={onClose}
      title={
        <Space align="center" size={8}>
          <CustomerServiceOutlined />
          <Text strong>Soporte</Text>
        </Space>
      }
      width={screens.md ? 460 : "100%"}
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleFinish}
        className={styles.form}
      >
        <Form.Item
          name="nombre"
          label="Nombre completo"
          rules={[{ required: true, message: "Ingresa tu nombre" }]}
        >
          <Input placeholder="Juan Pérez" />
        </Form.Item>
        <Form.Item
          name="email"
          label="Correo electrónico"
          rules={[
            { type: "email", message: "Correo inválido" },
            { required: false },
          ]}
        >
          <Input placeholder="juan@correo.com" />
        </Form.Item>
        <Form.Item
          name="asunto"
          label="Asunto"
          rules={[{ required: true, message: "Ingresa un asunto" }]}
        >
          <Input placeholder="Problema con mi boleto" />
        </Form.Item>
        <Form.Item
          name="mensaje"
          label="Descripción"
          rules={[{ required: true, message: "Describe tu consulta" }]}
        >
          <Input.TextArea rows={4} placeholder="¿En qué te podemos ayudar?" />
        </Form.Item>
        <Divider />
        <Space>
          <Button onClick={onClose}>Cancelar</Button>
          <Button type="primary" htmlType="submit">
            Enviar por WhatsApp
          </Button>
        </Space>
      </Form>
    </Drawer>
  );
}
