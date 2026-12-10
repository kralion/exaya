import { toWallClock } from "@/lib/supabase/dates";
import { qk } from "@/lib/supabase/keys";
import { useQueryClient } from "@tanstack/react-query";
import { asAppError } from "@/lib/supabase/errors";
import {
  useCreateEncomienda,
  useEncomienda,
  useUpdateEncomienda,
} from "@/shared/api/encomiendas/queries";
import { useViajesPorFechaCompleto } from "@/shared/api/viajes/queries";

import {
  Button,
  Col,
  DatePicker,
  Form,
  Input,
  Modal,
  Row,
  Select,
  Switch,
  Typography,
  theme,
} from "antd";
import { useMessageStore } from "@/stores/message-store";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { encomiendaSchema } from "@/schemas";
import dayjs, { type Dayjs } from "dayjs";
import { useSession } from "@/hooks/use-session";
import { BankOutlined, ApartmentOutlined } from "@ant-design/icons";
import { useValidarDni } from "@/shared/api/clientes/queries";
import { useEffect, useState } from "react";
import type { z } from "zod";
import styles from "./form.module.css";
const { Title, Text } = Typography;

export function EncomiendasForm({
  encomiendaIdToEdit,
  setEncomiendaIdToEdit,
  isModalOpen,
  setIsModalOpen,
  viajeId,
  salida,
}: {
  encomiendaIdToEdit: number | undefined;
  setEncomiendaIdToEdit: (id: number | undefined) => void;
  isModalOpen: boolean;
  setIsModalOpen: (value: boolean) => void;
  viajeId?: number;
  salida?: string;
}) {
  const [form] = Form.useForm();
  const { token } = theme.useToken();
  const { data: session } = useSession();

  const queryClient = useQueryClient();
  const { data: singleEncomienda } = useEncomienda(encomiendaIdToEdit ?? 0, {
    enabled: !!encomiendaIdToEdit,
  });
  const [remitenteDNI, setRemitenteDNI] = useState("");

  const [destinatarioDNI, setDestinatarioDNI] = useState("");
  const [dateQuery, setDateQuery] = useState(dayjs().startOf("day"));
  const {
    data: viajesDiariosDisponibles,
    isLoading: isLoadingViajesDiariosDisponibles,
  } = useViajesPorFechaCompleto(dateQuery.format("YYYY-MM-DD"));
  const openMessage = useMessageStore((state) => state.openMessage);
  const [facturaUI, setFacturaUI] = useState(false);

  const {
    mutateAsync: createEncomiendaMutation,
    isLoading: isLoadingCreateEncomienda,
  } = useCreateEncomienda();
  const {
    mutateAsync: updateEncomiendaMutation,
    isLoading: isLoadingUpdateEncomienda,
  } = useUpdateEncomienda();

  const { data: receptorInformacion } = useValidarDni(destinatarioDNI, {
    enabled:
      destinatarioDNI.length === 8 &&
      destinatarioDNI !== singleEncomienda?.response?.destinatario_dni,
  });
  const { data: remitenteInformacion } = useValidarDni(
    form.getFieldValue("remitente_dni") as string,
    {
      enabled:
        remitenteDNI.length === 8 &&
        remitenteDNI !== singleEncomienda?.response?.remitente_dni,
    }
  );

  async function handleUpdateEncomienda(
    values: z.infer<typeof encomiendaSchema>
  ) {
    await updateEncomiendaMutation(
      {
        ...values,
        usuario_id: session!.user.id,
        precio: parseFloat(values.precio.toString()),
        id: encomiendaIdToEdit!,
        viaje_id: values.viaje_id ?? null,
        razon_social: values.razon_social ?? null,
        ruc: values.ruc ?? null,
        fecha_envio: toWallClock(values.fecha_envio),
        remitente_nombres: remitenteInformacion?.data?.nombres
          ? remitenteInformacion?.data?.nombres
          : singleEncomienda?.response?.remitente_nombres || "",
        remitente_apellidos:
          `${remitenteInformacion?.data?.apellidoPaterno ?? ""} ${
            remitenteInformacion?.data?.apellidoMaterno ?? ""
          }` ||
          singleEncomienda?.response?.remitente_apellidos ||
          "",
        destinatario_nombres:
          receptorInformacion?.data?.nombres ||
          singleEncomienda?.response?.destinatario_nombres ||
          "",
        destinatario_apellidos:
          `${receptorInformacion?.data?.apellidoPaterno ?? ""} ${
            receptorInformacion?.data?.apellidoMaterno ?? ""
          }` ||
          singleEncomienda?.response?.destinatario_apellidos ||
          "",
      },

      {
        onSuccess: (response) => {
          openMessage({
            content: response.message,
            type: "success",
            duration: 3,
          });
          form.resetFields();
          setRemitenteDNI("");
          setDestinatarioDNI("");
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
  }
  async function handleCreateEncomienda(
    values: z.infer<typeof encomiendaSchema>
  ) {
    if (remitenteInformacion?.data === undefined) {
      return openMessage({
        content: "El DNI no existe en la base de datos de la RENIEC",
        duration: 3,
        type: "error",
      });
    }
    if (receptorInformacion?.data === undefined) {
      return openMessage({
        content: "El DNI no existe en la base de datos de la RENIEC",
        duration: 3,
        type: "error",
      });
    }
    await createEncomiendaMutation(
      {
        ...values,
        usuario_id: session!.user.id,
        precio: parseFloat(values.precio.toString()),
        viaje_id: values.viaje_id ?? null,
        razon_social: values.razon_social ?? null,
        ruc: values.ruc ?? null,
        fecha_envio: toWallClock(values.fecha_envio),
        remitente_nombres: remitenteInformacion.data.nombres,
        remitente_apellidos: `${remitenteInformacion.data.apellidoPaterno} ${remitenteInformacion.data.apellidoMaterno}`,
        destinatario_nombres: receptorInformacion.data.nombres,
        destinatario_apellidos: `${receptorInformacion.data.apellidoPaterno} ${receptorInformacion.data.apellidoMaterno}`,
      },

      {
        onSuccess: (response) => {
          form.resetFields();
          setRemitenteDNI("");
          setDestinatarioDNI("");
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
  }

  async function onFinish(values: z.infer<typeof encomiendaSchema>) {
    if (encomiendaIdToEdit) {
      await handleUpdateEncomienda(values);
    } else {
      await handleCreateEncomienda(values);
    }
    await queryClient.invalidateQueries({ queryKey: qk.encomiendas.all });
  }

  useEffect(() => {
    if (encomiendaIdToEdit && singleEncomienda?.response) {
      form.setFieldsValue({
        remitente_dni: singleEncomienda.response.remitente_dni,
        destinatario_dni: singleEncomienda.response.destinatario_dni,
        fecha_envio: dayjs(singleEncomienda.response.fecha_envio),
        viaje_id: singleEncomienda.response.viaje_id,
        factura: singleEncomienda.response.factura,
        ruc: singleEncomienda.response.ruc,
        destino: singleEncomienda.response.destino,
        razon_social: singleEncomienda.response.razon_social,
        pagado: singleEncomienda.response.pagado,
        precio: singleEncomienda.response.precio,
        descripcion: singleEncomienda.response.descripcion,
      });
      if (singleEncomienda.response.factura === true) {
        setFacturaUI(true);
      }
    }
  }, [singleEncomienda, encomiendaIdToEdit, form]);

  // Registro desde una fila de Boletos: la encomienda va para ese viaje.
  useEffect(() => {
    if (!isModalOpen || encomiendaIdToEdit || !viajeId) return;

    const fecha = salida ? dayjs(salida) : dayjs().startOf("day");
    setDateQuery(fecha.startOf("day"));
    form.setFieldsValue({ viaje_id: viajeId, fecha_envio: fecha });
  }, [isModalOpen, encomiendaIdToEdit, viajeId, salida, form]);

  function handleCancel() {
    setRemitenteDNI("");
    setDestinatarioDNI("");
    form.resetFields();
    setEncomiendaIdToEdit(undefined);
    setIsModalOpen(false);
  }

  return (
    <Modal
      centered
      width={600}
      footer={null}
      open={isModalOpen}
      onCancel={handleCancel}
      title={<Title level={5}>Registrar Encomienda</Title>}
    >
      <Form
        form={form}
        layout="vertical"
        name="register"
        // eslint-disable-next-line @typescript-eslint/no-misused-promises
        onFinish={onFinish}
        scrollToFirstError
        className={styles.form}
      >
        <Row gutter={[12, 0]}>
          <Col span={12}>
            <Form.Item
              name="remitente_dni"
              label="DNI del Remitente"
              rules={[
                {
                  required: true,
                  message: "Ingresa el DNI",
                  whitespace: true,
                },
                {
                  pattern: /^[0-9]+(\.[0-9]+)?$/,
                  message: "Solo valores numéricos",
                },
              ]}
              validateStatus={
                remitenteDNI === ""
                  ? ""
                  : remitenteInformacion?.status === "error"
                  ? "error"
                  : remitenteInformacion?.status === "success"
                  ? "success"
                  : "validating"
              }
              help={
                remitenteDNI === "" ? (
                  ""
                ) : remitenteInformacion?.status === "error" ? (
                  "El DNI no existe"
                ) : remitenteInformacion?.status === "success" ? (
                  <Text>
                    {remitenteInformacion?.data?.nombres}{" "}
                    {remitenteInformacion?.data?.apellidoPaterno}{" "}
                    {remitenteInformacion?.data?.apellidoMaterno}
                  </Text>
                ) : (
                  ""
                )
              }
            >
              <Input
                onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
                  setRemitenteDNI(event.target.value);
                }}
                type="number"
                maxLength={8}
                className={styles.full}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="destinatario_dni"
              label="DNI del Destinatario"
              rules={[
                {
                  required: true,
                  message: "Ingresa el DNI",
                  whitespace: true,
                },
                {
                  pattern: /^[0-9]+(\.[0-9]+)?$/,
                  message: "Solo valores numéricos",
                },
              ]}
              validateStatus={
                destinatarioDNI === ""
                  ? ""
                  : receptorInformacion?.status === "error"
                  ? "error"
                  : receptorInformacion?.status === "success"
                  ? "success"
                  : "validating"
              }
              help={
                destinatarioDNI === "" ? (
                  ""
                ) : receptorInformacion?.status === "error" ? (
                  "El DNI no existe"
                ) : receptorInformacion?.status === "success" ? (
                  <Text>
                    {receptorInformacion?.data?.nombres}{" "}
                    {receptorInformacion?.data?.apellidoPaterno}{" "}
                    {receptorInformacion?.data?.apellidoMaterno}
                  </Text>
                ) : (
                  ""
                )
              }
            >
              <Input
                onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
                  setDestinatarioDNI(event.target.value);
                }}
                type="number"
                maxLength={8}
                className={styles.full}
              />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={[12, 0]}>
          <Col span={12}>
            <Form.Item
              name="fecha_envio"
              label="Fecha de Envío"
              rules={[{ required: true, message: "Selecciona" }]}
            >
              <DatePicker
                onChange={(date) => setDateQuery(date)}
                placeholder=""
                className={styles.full}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="destino"
              label="Destino"
              rules={[{ required: true, message: "Requerido" }]}
            >
              <Select className={styles.full}>
                <Select.Option value="Huanta">Huanta</Select.Option>
                <Select.Option value="Ayacucho">Ayacucho</Select.Option>
                <Select.Option value="Huancayo">Huancayo</Select.Option>
              </Select>
            </Form.Item>
          </Col>
        </Row>
        <Form.Item
          name="precio"
          label="Precio"
          rules={[
            {
              min: 1,
              required: true,
              message: "Requerido",
            },
            {
              pattern: /^[0-9]+(\.[0-9]+)?$/,
              message: "Solo valores numéricos",
            },
          ]}
        >
          <Input addonBefore="S/." type="number" className={styles.full} />
        </Form.Item>
        <Row gutter={[12, 0]}>
          <Col span={12}>
            <Form.Item
              name="factura"
              label="Comprobante"
              rules={[
                {
                  required: true,
                  message: "Selecciona",
                },
              ]}
            >
              <Select onChange={(value) => setFacturaUI(value as boolean)}>
                <Select.Option value={false}>Boleto</Select.Option>
                <Select.Option value={true}>Factura</Select.Option>
              </Select>
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="pagado"
              tooltip="¿La encomienda va ir pagada
              ?"
              label="Pagado"
            >
              <Switch
                checkedChildren="Sí"
                unCheckedChildren="No"
                className={styles.switch}
                style={{ backgroundColor: token.colorError }}
              />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="descripcion" label="Descripción de la Encomienda">
          <Input.TextArea autoSize={{ minRows: 1, maxRows: 2 }} />
        </Form.Item>
        <Form.Item
          name="viaje_id"
          tooltip="En qué viaje llevará la encomienda"
          help="Opcional: deja sin seleccionar si aún no hay viaje asignado"
          label="Viaje"
        >
          <Select
            status="warning"
            loading={isLoadingViajesDiariosDisponibles}
            className={styles.full}
          >
            {viajesDiariosDisponibles?.response?.map(
              (viaje: {
                ruta: { ciudad_origen: string; ciudad_destino: string };
                id: number;
                salida: string;
              }) => (
                <Select.Option key={viaje.id} value={viaje.id}>
                  {viaje.ruta.ciudad_origen} - {viaje.ruta.ciudad_destino} -{" "}
                  {new Date(viaje.salida).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: true,
                  })}
                </Select.Option>
              )
            )}
          </Select>
        </Form.Item>
        {facturaUI === true ? (
          <>
            <Form.Item
              name="razon_social"
              label="Razón Social"
              rules={[
                {
                  required: true,
                  message: "Requerido",
                  whitespace: true,
                },
              ]}
            >
              <Input className={styles.full} addonBefore={<BankOutlined />} />
            </Form.Item>
            <Form.Item
              name="ruc"
              label="RUC"
              rules={[{ required: true, message: "Requerido" }]}
            >
              <Input
                type="number"
                addonBefore={<ApartmentOutlined />}
                maxLength={11}
                className={styles.full}
              />
            </Form.Item>
          </>
        ) : null}

        <div className={styles.actions}>
          <Button
            htmlType="submit"
            type="primary"
            loading={isLoadingCreateEncomienda || isLoadingUpdateEncomienda}
          >
            {encomiendaIdToEdit ? "Guardar Cambios" : "Registrar"}
          </Button>
          <Button htmlType="reset" onClick={handleCancel}>
            Cancelar
          </Button>
        </div>
      </Form>
    </Modal>
  );
}
