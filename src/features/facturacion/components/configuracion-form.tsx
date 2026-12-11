import { asAppError } from "@/lib/supabase/errors";
import {
  useConfiguracionFacturacion,
  useGuardarConfiguracionFacturacion,
} from "@/shared/api/facturacion/queries";
import type { ConfiguracionFacturacionInput } from "@/shared/api/facturacion/types";
import { useMessageStore } from "@/stores/message-store";
import {
  Alert,
  Button,
  Form,
  Input,
  Select,
  Space,
  Switch,
  Typography,
} from "antd";
import { useEffect } from "react";

const { Paragraph, Title } = Typography;

/**
 * Configuración de facturación electrónica de la empresa.
 *
 * Las credenciales (ruta y token del proveedor) se guardan en el servidor y no
 * vuelven nunca al navegador: si ya hay unas guardadas, los dos campos vacíos las
 * conservan y el formulario sólo avisa de que están puestas.
 */
export function ConfiguracionForm() {
  const [form] = Form.useForm<ConfiguracionFacturacionInput>();
  const { data, isLoading } = useConfiguracionFacturacion();
  const { mutateAsync, isLoading: isSaving } =
    useGuardarConfiguracionFacturacion();
  const openMessage = useMessageStore((state) => state.openMessage);

  useEffect(() => {
    if (!data) return;
    form.setFieldsValue({
      entorno: data.entorno,
      ruc: data.ruc,
      razonSocial: data.razonSocial,
      nombreComercial: data.nombreComercial ?? undefined,
      direccion: data.direccion,
      ubigeo: data.ubigeo,
      emitirAutomaticamente: data.emitirAutomaticamente,
      activo: data.activo,
      rutaApi: undefined,
      tokenApi: undefined,
    });
  }, [data, form]);

  const onFinish = async (values: ConfiguracionFacturacionInput) => {
    try {
      const response = await mutateAsync(values);
      openMessage({
        content: response.message,
        type: "success",
        duration: 3,
      });
      form.setFieldsValue({ rutaApi: undefined, tokenApi: undefined });
    } catch (error) {
      openMessage({
        content: asAppError(error).message,
        type: "error",
        duration: 3,
      });
    }
  };

  return (
    <Form
      form={form}
      layout="vertical"
      // eslint-disable-next-line @typescript-eslint/no-misused-promises
      onFinish={onFinish}
      initialValues={{
        entorno: "PRODUCCION",
        activo: false,
        emitirAutomaticamente: true,
      }}
      style={{ maxWidth: 480 }}
      disabled={isLoading}
    >
      <Title level={5}>Configuración de Facturación Electrónica</Title>
      <Paragraph type="secondary">
        Las series de cada agencia se configuran en la sede (B001… para boletas,
        F001… para facturas): el comprobante usa la serie y el número que la base
        ya le asignó al boleto.
      </Paragraph>

      {data?.tokenConfigurado ? (
        <Alert
          type="success"
          showIcon
          message="Credenciales de Nubefact guardadas"
          description="Déjalas en blanco para conservarlas."
        />
      ) : (
        <Alert
          type="warning"
          showIcon
          message="Sin credenciales de Nubefact"
          description="Sin ruta y token no se puede emitir ningún comprobante."
        />
      )}

      <Form.Item
        name="ruc"
        label="RUC"
        rules={[
          { required: true, message: "Ingresa el RUC" },
          { pattern: /^\d{11}$/, message: "El RUC tiene 11 dígitos" },
        ]}
      >
        <Input maxLength={11} placeholder="20605475427" />
      </Form.Item>
      <Form.Item
        name="razonSocial"
        label="Razón social"
        rules={[{ required: true, message: "Ingresa la razón social" }]}
      >
        <Input maxLength={100} />
      </Form.Item>
      <Form.Item name="nombreComercial" label="Nombre comercial">
        <Input maxLength={100} />
      </Form.Item>
      <Form.Item
        name="direccion"
        label="Dirección"
        rules={[{ required: true, message: "Ingresa la dirección" }]}
      >
        <Input maxLength={100} />
      </Form.Item>
      <Form.Item
        name="ubigeo"
        label="Ubigeo"
        rules={[
          { required: true, message: "Ingresa el ubigeo" },
          { pattern: /^\d{6}$/, message: "El ubigeo tiene 6 dígitos" },
        ]}
      >
        <Input maxLength={6} placeholder="120101" />
      </Form.Item>
      <Form.Item
        name="entorno"
        label="Entorno"
        rules={[{ required: true, message: "Elige el entorno" }]}
      >
        <Select
          options={[
            { value: "PRUEBA", label: "Prueba" },
            { value: "PRODUCCION", label: "Producción" },
          ]}
        />
      </Form.Item>
      <Form.Item
        name="rutaApi"
        label="Ruta de la API"
        help="Cópiala de Nubefact: API (Integración) → locales asignados."
      >
        <Input placeholder="https://api.nubefact.com/api/v1/…" />
      </Form.Item>
      <Form.Item name="tokenApi" label="Token">
        <Input.Password autoComplete="off" />
      </Form.Item>
      <Form.Item
        name="activo"
        label="Facturación activa"
        valuePropName="checked"
      >
        <Switch />
      </Form.Item>
      <Form.Item
        name="emitirAutomaticamente"
        label="Emitir al vender el boleto"
        valuePropName="checked"
      >
        <Switch />
      </Form.Item>
      <Space>
        <Button type="primary" htmlType="submit" loading={isSaving}>
          Guardar
        </Button>
      </Space>
    </Form>
  );
}
