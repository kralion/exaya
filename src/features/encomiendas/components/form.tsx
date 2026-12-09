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
  DatePicker,
  Form,
  Input,
  Modal,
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
import { customAlphabet } from "nanoid";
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
  encomiendaIdToEdit: string;
  setEncomiendaIdToEdit: (id: string) => void;
  isModalOpen: boolean;
  setIsModalOpen: (value: boolean) => void;
  viajeId?: string;
  salida?: string;
}) {
  const [form] = Form.useForm();
  const { token } = theme.useToken();
  const { data: session } = useSession();

  const nanoid = customAlphabet("0123456789abcdef", 6);

  const [trackingCode, setTrackingCode] = useState(nanoid());
  const queryClient = useQueryClient();
  const { data: singleEncomienda } = useEncomienda(encomiendaIdToEdit, {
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
      destinatarioDNI !== singleEncomienda?.response?.destinatarioDni,
  });
  const { data: remitenteInformacion } = useValidarDni(
    form.getFieldValue("remitenteDni") as string,
    {
      enabled:
        remitenteDNI.length === 8 &&
        remitenteDNI !== singleEncomienda?.response?.remitenteDni,
    }
  );

  async function handleUpdateEncomienda(
    values: z.infer<typeof encomiendaSchema>
  ) {
    const serie: "B001" | "F001" = values.factura ? "F001" : "B001";

    await updateEncomiendaMutation(
      {
        ...values,
        usuarioId: session?.user?.id as string,
        codigoRastreo: trackingCode,
        precio: parseFloat(values.precio.toString()),
        id: encomiendaIdToEdit,
        serie,
        razonSocial: values.razonSocial ?? null,
        ruc: values.ruc ?? null,
        fechaEnvio: toWallClock(values.fechaEnvio),
        remitenteNombres: remitenteInformacion?.data?.nombres
          ? remitenteInformacion?.data?.nombres
          : singleEncomienda?.response?.remitenteNombres || "",
        remitenteApellidos:
          `${remitenteInformacion?.data?.apellidoPaterno ?? ""} ${
            remitenteInformacion?.data?.apellidoMaterno ?? ""
          }` ||
          singleEncomienda?.response?.remitenteApellidos ||
          "",
        destinatarioNombres:
          receptorInformacion?.data?.nombres ||
          singleEncomienda?.response?.destinatarioNombres ||
          "",
        destinatarioApellidos:
          `${receptorInformacion?.data?.apellidoPaterno ?? ""} ${
            receptorInformacion?.data?.apellidoMaterno ?? ""
          }` ||
          singleEncomienda?.response?.destinatarioApellidos ||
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
    const serie: "B001" | "F001" = values.factura ? "F001" : "B001";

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
        usuarioId: session?.user?.id as string,
        precio: parseFloat(values.precio.toString()),
        codigoRastreo: trackingCode,
        serie,
        razonSocial: values.razonSocial ?? null,
        ruc: values.ruc ?? null,
        fechaEnvio: toWallClock(values.fechaEnvio),
        remitenteNombres: remitenteInformacion.data.nombres,
        remitenteApellidos: `${remitenteInformacion.data.apellidoPaterno} ${remitenteInformacion.data.apellidoMaterno}`,
        destinatarioNombres: receptorInformacion.data.nombres,
        destinatarioApellidos: `${receptorInformacion.data.apellidoPaterno} ${receptorInformacion.data.apellidoMaterno}`,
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
        remitenteDni: singleEncomienda.response.remitenteDni,
        destinatarioDni: singleEncomienda.response.destinatarioDni,
        fechaEnvio: dayjs(singleEncomienda.response.fechaEnvio),
        viajeId: singleEncomienda.response.viajeId,
        codigoRastreo: setTrackingCode(singleEncomienda.response.codigoRastreo),
        factura: singleEncomienda.response.factura,
        ruc: singleEncomienda.response.ruc,
        destino: singleEncomienda.response.destino,
        razonSocial: singleEncomienda.response.razonSocial,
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
    form.setFieldsValue({ viajeId, fechaEnvio: fecha });
  }, [isModalOpen, encomiendaIdToEdit, viajeId, salida, form]);

  function handleCancel() {
    setRemitenteDNI("");
    setDestinatarioDNI("");
    form.resetFields();
    setEncomiendaIdToEdit("");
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
        <Form.Item
          name="remitenteDni"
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

        <Form.Item
          name="destinatarioDni"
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
        <Form.Item
          name="fechaEnvio"
          label="Fecha de Envío"
          rules={[{ required: true, message: "Selecciona" }]}
        >
          <DatePicker
            onChange={(date) => setDateQuery(date)}
            placeholder=""
            className={styles.full}
          />
        </Form.Item>
        <Form.Item
          name="viajeId"
          tooltip="En qué viaje llevará la encomienda"
          help="Sé cuidadoso, este valor es importante"
          label="Viaje"
          rules={[
            {
              required: true,
              message: "Selecciona",
            },
          ]}
        >
          <Select
            status="warning"
            loading={isLoadingViajesDiariosDisponibles}
            className={styles.full}
          >
            {viajesDiariosDisponibles?.response?.map(
              (viaje: {
                ruta: { ciudadOrigen: string; ciudadDestino: string };
                id: string;
                salida: string;
              }) => (
                <Select.Option key={viaje.id} value={viaje.id}>
                  {viaje.ruta.ciudadOrigen} - {viaje.ruta.ciudadDestino} -{" "}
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
        <Form.Item name="descripcion" label="Descripción de la Encomienda">
          <Input.TextArea autoSize={{ minRows: 1, maxRows: 2 }} />
        </Form.Item>
        {facturaUI === true ? (
          <>
            <Form.Item
              name="razonSocial"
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
