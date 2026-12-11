import { asAppError } from "@/lib/supabase/errors";
import { useViajeCompleto } from "@/shared/api/viajes/queries";

import { useMessageStore } from "@/stores/message-store";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { viajeSchema } from "@/schemas";
import { useRutas } from "@/shared/api/rutas/queries";
import { useBuses, useConductores } from "@/shared/api/bus-conductor/queries";
import { useCreateViaje, useUpdateViaje } from "@/shared/api/viajes/queries";
import {
  Button,
  DatePicker,
  Flex,
  Form,
  Input,
  Modal,
  Select,
  Typography,
} from "antd";
import dayjs from "dayjs";
import { useSession } from "@/hooks/use-session";
import { useEffect } from "react";
import type { z } from "zod";
import styles from "./viaje-form.module.css";
const { Title, Text } = Typography;

export function ViajeForm({
  idToEdit,
  setIdToEdit,
  isModalOpen,
  setIsModalOpen,
}: {
  idToEdit: number | undefined;
  setIdToEdit: (id: number | undefined) => void;
  isModalOpen: boolean;
  setIsModalOpen: (value: boolean) => void;
}) {
  const [form] = Form.useForm();
  const { data: conductoresRegistrados, isLoading: isLoadingConductores } =
    useConductores();
  const createViajeMutation = useCreateViaje();
  const { data: session } = useSession();
  const { data: rutas, isLoading: isLoadingRutas } = useRutas();
  const { data: bus, isLoading: isLoadingBus } = useBuses();
  const { data: singleViaje } = useViajeCompleto(idToEdit!, {
    enabled: !!idToEdit,
  });
  const openMessage = useMessageStore((state) => state.openMessage);
  const updateViajeMutation = useUpdateViaje();

  function handleCancel() {
    form.resetFields();
    setIdToEdit(undefined);
    setIsModalOpen(false);
  }

  function handleEditViaje(values: z.infer<typeof viajeSchema>) {
    updateViajeMutation.mutate(
      {
        id: idToEdit!,
        usuario_id: session!.user.id,
        bus_id: values.busId,
        ruta_id: values.rutaId,
        salida: new Date(dayjs(values.salida).format("YYYY-MM-DD HH:mm:ss")),
        // No se fuerza `estado` en edición: editar un viaje no debe reactivar uno
        // cancelado silenciosamente. El estado solo se cambia desde el control
        // dedicado (marcarCancelado).
        tarifa_general: values.tarifaGeneral,
        conductores: values.conductores,
        tarifas: [values.tarifaGeneral],
      },
      {
        onSuccess: (response) => {
          openMessage({
            content: response.message,
            duration: 3,
            type: "success",
          });
          handleCancel();
        },
        onError: (error: unknown) => {
          openMessage({
            content: asAppError(error).message,
            duration: 3,
            type: "error",
          });
        },
      }
    );
  }
  function createViaje(values: z.infer<typeof viajeSchema>) {
    createViajeMutation.mutate(
      {
        usuario_id: session!.user.id,
        bus_id: values.busId,
        ruta_id: values.rutaId,
        salida: new Date(dayjs(values.salida).format("YYYY-MM-DD HH:mm:ss")),
        estado: "DISPONIBLE",
        tarifa_general: values.tarifaGeneral,
        conductores: values.conductores,
        tarifas: [values.tarifaGeneral],
      },
      {
        onSuccess: (response) => {
          openMessage({
            content: response.message,
            duration: 3,
            type: "success",
          });
          handleCancel();
        },
        onError: (error: unknown) => {
          openMessage({
            content: asAppError(error).message,
            duration: 3,
            type: "error",
          });
        },
      }
    );
  }
  const onFinish = (values: z.infer<typeof viajeSchema>) => {
    if (idToEdit) {
      handleEditViaje(values);
    } else {
      createViaje(values);
    }
  };
  useEffect(() => {
    if (idToEdit && singleViaje?.response) {
      form.setFieldsValue({
        rutaId: singleViaje?.response?.ruta_id,
        busId: singleViaje?.response?.bus_id,
        salida: dayjs(singleViaje?.response?.salida),
        conductores: singleViaje?.response?.conductores.map(
          (conductor) => conductor.id
        ),
        tarifas: singleViaje?.response?.tarifas ?? [],
        tarifaGeneral: singleViaje?.response?.tarifas?.[0] ?? "",
      });
    }
  }, [singleViaje, form, idToEdit]);

  return (
    <Modal
      centered
      title={
        <Title level={3}>{idToEdit ? "Editar Viaje" : "Nuevo Viaje"}</Title>
      }
      open={isModalOpen}
      onCancel={handleCancel}
      footer={null}
    >
      <Text className={styles.light}>
        Ingrese los datos del viaje a {idToEdit ? "editar" : "crear"}
      </Text>
      <Form
        form={form}
        layout="vertical"
        name="viaje-form"
        className={styles.form}
        onFinish={onFinish}
      >
        <Form.Item
          name="rutaId"
          label="Ruta"
          rules={[{ required: true, message: "Requerido" }]}
        >
          <Select placeholder="Ruta" allowClear loading={isLoadingRutas}>
            {rutas?.map(
              (ruta: {
                id: number;
                ciudad_origen: string;
                ciudad_destino: string;
              }) => (
                <Select.Option key={ruta.id} value={ruta.id}>
                  {ruta.ciudad_origen} - {ruta.ciudad_destino}
                </Select.Option>
              )
            )}
          </Select>
        </Form.Item>

        <Form.Item
          name="busId"
          label="Bus"
          rules={[{ required: true, message: "Requerido" }]}
        >
          <Select loading={isLoadingBus} placeholder="Bus" allowClear>
            {bus?.map((bus: { id: number; placa: string }) => (
              <Select.Option key={bus.id} value={bus.id}>
                {bus.placa}
              </Select.Option>
            ))}
          </Select>
        </Form.Item>

        <Form.Item
          label="Embarque"
          rules={[{ required: true, message: "Requerido" }]}
          name="salida"
        >
          <DatePicker
            className={styles.full}
            showTime
            use12Hours
            minuteStep={15}
            showNow={false}
            placeholder="Embarque"
            format="YYYY-MM-DD HH:mm"
          />
        </Form.Item>

        <Form.Item
          name="tarifaGeneral"
          label="Tarifa"
          rules={[
            {
              required: true,
              message: "Requerido",
            },
            {
              pattern: /^[0-9]+(\.[0-9]+)?$/,
              message: "Solo valores numéricos",
            },
          ]}
        >
          <Input
            addonBefore="S/."
            type="number"
            placeholder="Tarifa"
            maxLength={2}
            onChange={(e) => {
              form.setFieldsValue({
                tarifaGeneral: parseInt(e.target.value),
              });
            }}
          />
        </Form.Item>
        <Form.Item
          name="conductores"
          label="Conductores"
          rules={[{ required: true, message: "Requerido para el manifiesto" }]}
        >
          <Select
            mode="multiple"
            loading={isLoadingConductores}
            placeholder="Conductores"
          >
            {conductoresRegistrados?.map(
              (conductor: {
                id: number;
                nombres: string;
                apellidos: string;
              }) => (
                <Select.Option key={conductor.id} value={conductor.id}>
                  {conductor.nombres.split(" ")[0]}{" "}
                  {conductor.apellidos.split(" ")[0]}
                </Select.Option>
              )
            )}
          </Select>
        </Form.Item>

        <Flex gap={8} justify="end">
          <Button htmlType="button" danger onClick={handleCancel}>
            Cancelar
          </Button>
          <Button
            disabled={
              createViajeMutation.isLoading || updateViajeMutation.isLoading
            }
            loading={
              createViajeMutation.isLoading || updateViajeMutation.isLoading
            }
            htmlType="submit"
            type="primary"
          >
            {idToEdit ? "Guardar Cambios" : "Crear Viaje"}
          </Button>
        </Flex>
      </Form>
    </Modal>
  );
}
