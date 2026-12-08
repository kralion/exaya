import { asAppError } from "@/lib/supabase/errors";
import { useViajeCompleto } from "@/shared/api/viajes/queries";

import { useMessageStore } from "@/stores/message-store";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { viajeSchema } from "@/schemas";
import { api } from "@/utils/api";
import { useRutas } from "@/shared/api/rutas/queries";
import {
  useBuses,
  useConductores,
} from "@/shared/api/bus-conductor/queries";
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
const { Title, Text } = Typography;

export function ViajesForm({
  idToEdit,
  setIdToEdit,
  isModalOpen,
  setIsModalOpen,
}: {
  idToEdit: string;
  setIdToEdit: (id: string) => void;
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
  const { data: singleViaje } = useViajeCompleto(idToEdit, {
    enabled: !!idToEdit,
  });
  const openMessage = useMessageStore((state) => state.openMessage);
  const updateViajeMutation = useUpdateViaje();

  function handleCancel() {
    form.resetFields();
    setIdToEdit("");
    setIsModalOpen(false);
  }

  function handleEditViaje(values: z.infer<typeof viajeSchema>) {
    updateViajeMutation.mutate(
      {
        ...values,
        id: idToEdit,
        salida: new Date(dayjs(values.salida).format("YYYY-MM-DD HH:mm:ss")),
        usuarioId: session?.user?.id as string,
        estado: "DISPONIBLE",
        tarifas: [
          values.tarifaGeneral,
          values.tarifaGeneral - 5,
          values.tarifaGeneral - 8,
        ],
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
        ...values,
        usuarioId: session?.user?.id as string,
        salida: new Date(dayjs(values.salida).format("YYYY-MM-DD HH:mm:ss")),
        estado: "DISPONIBLE",

        tarifas: [
          values.tarifaGeneral,
          values.tarifaGeneral - 5,
          values.tarifaGeneral - 8,
        ],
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
        rutaId: singleViaje?.response?.rutaId,
        busId: singleViaje?.response?.busId,
        salida: dayjs(singleViaje?.response?.salida),
        conductores: singleViaje?.response?.conductores.map(
          (conductor) => conductor.id
        ),
        tarifas: singleViaje?.response?.tarifas ?? [],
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
      <Text className="font-light">
        Ingrese los datos del viaje a {idToEdit ? "editar" : "crear"}
      </Text>
      <Form
        form={form}
        layout="vertical"
        name="viaje-form"
        className="mt-6 w-full"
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
                id: string;
                ciudadOrigen: string;
                ciudadDestino: string;
              }) => (
                <Select.Option key={ruta.id} value={ruta.id}>
                  {ruta.ciudadOrigen} - {ruta.ciudadDestino}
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
          <Select
            loading={isLoadingBus}
            placeholder="Bus"
            allowClear
          >
            {bus?.map((bus: { id: string; placa: string }) => (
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
            className="w-full"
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
                id: string;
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
          <Button
            htmlType="button"
            danger
            onClick={handleCancel}
          >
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
