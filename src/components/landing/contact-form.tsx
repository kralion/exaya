import { Button, Checkbox, Flex, Form, Input } from "antd";

type TContact = {
  nombres: string;
  apellidos: string;
  empresa: string;
  email: string;
  mensaje: string;
  notificaciones: boolean;
};

const onFinish = (values: TContact) => {
  console.log("Success:", values);
};

export default function ContactForm() {
  return (
    <Form
      name="contact"
      layout="vertical"
      style={{ maxWidth: 600, width: "100%" }}
      initialValues={{ notificaciones: true }}
      onFinish={onFinish}
      autoComplete="off"
    >
      <Flex gap={16}>
        <Form.Item name="nombres" label="Nombres" style={{ flex: 1 }}>
          <Input size="large" />
        </Form.Item>
        <Form.Item name="apellidos" label="Apellidos" style={{ flex: 1 }}>
          <Input size="large" />
        </Form.Item>
      </Flex>

      <Form.Item name="empresa" label="Nombre de la empresa">
        <Input size="large" />
      </Form.Item>

      <Form.Item name="email" label="Email">
        <Input size="large" />
      </Form.Item>

      <Form.Item name="mensaje" label="Mensaje">
        <Input.TextArea rows={4} />
      </Form.Item>

      <Form.Item name="notificaciones" valuePropName="checked">
        <Checkbox>
          Me gustaría recibir correos sobre las nuevas actualizaciones de Exaya.
        </Checkbox>
      </Form.Item>

      <Form.Item style={{ marginBottom: 0 }}>
        <Button type="primary" htmlType="submit" block>
          Enviar mensaje
        </Button>
      </Form.Item>
    </Form>
  );
}
