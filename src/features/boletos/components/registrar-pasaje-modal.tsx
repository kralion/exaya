import { asAppError } from "@/lib/supabase/errors";
import {
  useBoleto,
  useBoletosPorViaje,
  useAnularBoleto,
  useUpdateBoleto,
} from "@/shared/api/boletos/queries";

import { EnviarBoleto } from "./enviar-boleto";
import { TravelTicketDetails } from "./ticket-details";
import TravelTicketPrint from "./travel-ticket";
import { useMessageStore } from "@/stores/message-store";
import { useViajePublico } from "@/shared/api/viajes/queries";
import {
  useAsientosOcupados,
  useCreateBoleto,
} from "@/shared/api/boletos/queries";
import { useValidarDni } from "@/shared/api/clientes/queries";
import { useSede } from "@/shared/api/sedes/queries";
import {
  useConfiguracionFacturacion,
  useEmitirComprobante,
} from "@/shared/api/facturacion/queries";
import {
  Button,
  Divider,
  Form,
  Image,
  Input,
  Modal,
  Radio,
  Select,
  Space,
  Steps,
  Typography,
  theme,
} from "antd";
import { confirmDelete } from "@/components/common/confirm-delete";
import { useSession } from "@/hooks/use-session";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { BorderOutlined, PhoneOutlined } from "@ant-design/icons";
import type { z } from "zod";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { boletoSchema } from "@/schemas";
import { useReactToPrint } from "react-to-print";
import styles from "./registrar-pasaje-modal.module.css";
const { Title, Text } = Typography;
type BoletoEstado = "DISPONIBLE" | "RESERVADO" | "PAGADO";

export const RegistrarPasajeModal = ({ viajeId }: { viajeId: number }) => {
  const [open, setOpen] = useState(false);
  const [print, setPrint] = useState(false);
  const openMessage = useMessageStore((state) => state.openMessage);
  const [pasajeroDNI, setPasajeroDNI] = useState("");
  const [openRegister, setOpenRegister] = useState(false);
  const [form] = Form.useForm();
  const { token } = theme.useToken();
  const [selectedSeat, setSelectedSeat] = useState(1);
  const { data: viaje, isLoading: isLoadingViaje } = useViajePublico(viajeId, {
    enabled: open,
  });

  const { data: session } = useSession();
  const { data: sede } = useSede(session?.user.sedeId ?? 0, { enabled: open });
  const { data: boletosVendidos, refetch: refetchBoletosVendidos } =
    useAsientosOcupados(viajeId, "PAGADO", { enabled: open });
  const [boletoStatus, setBoletoStatus] =
    useState<z.infer<typeof boletoSchema>["estado"]>("DISPONIBLE");
  const { data: boletosReservados, refetch: refetchBoletosReservados } =
    useAsientosOcupados(viajeId, "RESERVADO", { enabled: open });
  const { mutateAsync: createBoletoMutation, isLoading } = useCreateBoleto();
  // Emisión: sólo si la empresa la tiene activa; nunca bloquea la venta.
  const { data: facturacion } = useConfiguracionFacturacion();
  const { mutateAsync: emitirComprobanteMutation } = useEmitirComprobante();
  const selectedBoleto = viaje?.response?.boletos.find(
    (boleto) => boleto.asiento === selectedSeat
  );
  const { data: boletosViaje, refetch: refetchBoletosViaje } =
    useBoletosPorViaje(viajeId, { enabled: open });

  const { data: boletoSingle } = useBoleto(selectedBoleto?.id ?? 0, {
    enabled: open && !!selectedBoleto,
  });

  const {
    mutateAsync: updateBoletoMutation,
    isLoading: isLoadingUpdateBoleto,
  } = useUpdateBoleto();

  const { data: reniecResponse, error: errorValidacionDNI } = useValidarDni(
    pasajeroDNI ?? "",
    { enabled: pasajeroDNI?.length === 8 }
  );
  const seats = Array.from(
    { length: viaje?.response?.bus.asientos || 40 },
    (_, i) => i + 1
  );
  const ref = useRef(null);
  const {
    mutateAsync: anularBoletoMutation,
    isLoading: isLoadingAnularBoleto,
  } = useAnularBoleto();

  async function anularBoleto(id: number) {
    await anularBoletoMutation(
      { id },
      {
        // eslint-disable-next-line @typescript-eslint/no-misused-promises
        onSuccess: async (response) => {
          openMessage({
            content: response.message,
            type: "success",
            duration: 3,
          });

          await refetchBoletosViaje();
          await refetchBoletosReservados();
          await refetchBoletosVendidos();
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

  /**
   * Emisión del comprobante del boleto recién vendido.
   *
   * La venta ya está guardada, así que un fallo del proveedor sólo avisa: el
   * comprobante queda pendiente y se puede reintentar.
   */
  async function emitirComprobante(boletoId: number) {
    try {
      const response = await emitirComprobanteMutation({ boletoId });
      openMessage({
        content: response.message,
        type: "success",
        duration: 3,
      });
    } catch (error) {
      openMessage({
        content: asAppError(error).message,
        type: "warning",
        duration: 4,
      });
    }
  }

  const printDocument = useReactToPrint({
    documentTitle: `Boleto de Viaje - Asiento ${selectedBoleto?.asiento ?? ""}`,
    contentRef: ref,
    pageStyle: "@media print { .page-break { page-break-before: always; } }",
  });

  const handlePrint = () => {
    setPrint(true);
    printDocument();
  };

  async function createBoleto(values: z.infer<typeof boletoSchema>) {
    const apellidosCliente = `${reniecResponse?.data?.apellidoPaterno ?? ""} ${
      reniecResponse?.data?.apellidoMaterno ?? ""
    }`;

    if (!apellidosCliente) {
      return null;
    }
    await createBoletoMutation(
      {
        ...values,
        usuario_id: session!.user.id,
        pasajero_email: values.pasajero_email?.trim() || null,
        pasajero_telefono: values.pasajero_telefono?.trim() || null,
        pasajero_dni: values.pasajero_dni.toString(),
        asiento: selectedSeat,
        estado: boletoStatus,
        viaje_id: viajeId,
        pasajero_nombres:
          reniecResponse?.data?.nombres ?? values.pasajero_nombres,
        pasajero_apellidos: apellidosCliente,
      },
      {
        onSuccess: (response) => {
          openMessage({
            content: response.message,
            type: "success",
            duration: 3,
          });
          setOpenRegister(false);
          form.resetFields();
          setPasajeroDNI("");

          // La venta ya está guardada: un fallo del comprobante no la deshace.
          if (
            boletoStatus === "PAGADO" &&
            facturacion?.activo &&
            facturacion.emitirAutomaticamente
          ) {
            void emitirComprobante(response.id);
          }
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

  async function updateBoleto(values: z.infer<typeof boletoSchema>) {
    const apellidosCliente = `${reniecResponse?.data?.apellidoPaterno ?? ""} ${
      reniecResponse?.data?.apellidoMaterno ?? ""
    }`;
    if (!apellidosCliente) {
      return null;
    }
    await updateBoletoMutation(
      {
        ...values,
        id: selectedBoleto!.id,
        usuario_id: session!.user.id,
        pasajero_email: values.pasajero_email?.trim() || null,
        pasajero_telefono: values.pasajero_telefono?.trim() || null,
        pasajero_dni: values.pasajero_dni.toString(),
        asiento: selectedSeat,
        estado: boletoStatus,
        viaje_id: viajeId,
        pasajero_nombres:
          reniecResponse?.data?.nombres ?? values.pasajero_nombres,
        pasajero_apellidos: apellidosCliente,
      },
      {
        onSuccess: (response) => {
          openMessage({
            content: response.message,
            type: "success",
            duration: 3,
          });
          setOpenRegister(false);
          form.resetFields();
          setPasajeroDNI("");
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

  async function onFinish(values: z.infer<typeof boletoSchema>) {
    if (selectedBoleto) {
      await updateBoleto(values);
    } else {
      await createBoleto(values);
    }
    await refetchBoletosViaje();
    await refetchBoletosReservados();
    await refetchBoletosVendidos();
  }

  useEffect(() => {
    if (selectedBoleto?.id) {
      form.setFieldsValue({
        pasajero_dni: boletoSingle?.response?.pasajero_dni,
        pasajero_email: boletoSingle?.response?.pasajero_email,
        // El CHECK guarda E.164: el campo pide los 9 dígitos.
        pasajero_telefono: boletoSingle?.response?.pasajero_telefono
          ?.replace(/\D/g, "")
          .slice(-9),
        precio: boletoSingle?.response?.precio,
        estado: boletoSingle?.response?.estado,
        destino: boletoSingle?.response?.destino,
      });
      setBoletoStatus(boletoSingle?.response?.estado as BoletoEstado);
    }
  }, [selectedBoleto?.id, form, boletoSingle?.response]);
  const handleSeatClick = (seatNumber: number) => {
    setSelectedSeat(seatNumber);
    setOpenRegister(true);
  };

  return (
    <div className={styles.desktopOnly}>
      <Typography onClick={() => setOpen(true)}>Registrar boleto</Typography>
      <Modal
        title={
          <div>
            <Title level={4}>Distribución de Asientos</Title>
            <Divider className={styles.dividerNoTop} />
          </div>
        }
        centered
        open={open}
        onCancel={() => {
          setPasajeroDNI("");
          setOpen(false);
        }}
        footer={null}
        width={660}
      >
        <div>
          <Space className={styles.topRow}>
            <div className={styles.seatGrid}>
              {seats.map((seatNumber, index) => (
                <div
                  key={seatNumber}
                  className={`${styles.seat} ${
                    (index % 4 === 1 || index % 4 === 3) &&
                    index !== seats.length - 1
                      ? styles.seatGap
                      : styles.seatTight
                  }`}
                >
                  <svg
                    key={seatNumber}
                    onClick={() => handleSeatClick(seatNumber)}
                    width="50"
                    height="50"
                    viewBox="0 0 24 22"
                  >
                    <path
                      style={
                        boletosReservados?.response?.some(
                          (boleto) => boleto.asiento === seatNumber
                        )
                          ? { fill: token.colorWarningBg, stroke: token.colorWarning }
                          : boletosVendidos?.response?.some(
                              (boleto) => boleto.asiento === seatNumber
                            )
                          ? { fill: token.colorSuccessBg, stroke: token.colorSuccess }
                          : { fill: token.colorBgContainer, stroke: token.colorTextSecondary }
                      }
                      d="M7.38,15a1,1,0,0,1,.9.55A2.61,2.61,0,0,0,10.62,17h2.94a2.61,2.61,0,0,0,2.34-1.45,1,1,0,0,1,.9-.55h1.62L19,8.68a1,1,0,0,0-.55-1L17.06,7l-.81-3.24a1,1,0,0,0-1-.76H8.72a1,1,0,0,0-1,.76L6.94,7l-1.39.69a1,1,0,0,0-.55,1L5.58,15Z"
                    ></path>

                    <path
                      style={
                        boletosViaje?.response?.some(
                          (boleto) =>
                            boleto.asiento === seatNumber &&
                            sede?.response?.agencia === "Huanta"
                        )
                          ? { fill: token.colorPrimaryBg, stroke: token.colorPrimary }
                          : boletosViaje?.response?.some(
                              (boleto) =>
                                boleto.asiento === seatNumber &&
                                sede?.response?.agencia === "Ayacucho"
                            )
                          ? { fill: token.colorInfoBg, stroke: token.colorInfo }
                          : boletosViaje?.response?.some(
                              (boleto) =>
                                boleto.asiento === seatNumber &&
                                sede?.response?.agencia === "Huancayo"
                            )
                          ? { fill: token.colorErrorBg, stroke: token.colorError }
                          : { fill: token.colorFillSecondary, stroke: token.colorTextSecondary }
                      }
                      d="M16.8,15H19a1,1,0,0,1,1,1.16l-.53,3.17a2,2,0,0,1-2,1.67h-11a2,2,0,0,1-2-1.67L4,16.16A1,1,0,0,1,5,15H7.38a1,1,0,0,1,.9.55h0A2.61,2.61,0,0,0,10.62,17h2.94a2.61,2.61,0,0,0,2.34-1.45h0A1,1,0,0,1,16.8,15Z"
                    ></path>
                    <text
                      x="50%"
                      y="50%"
                      textAnchor="middle"
                      dy=".3em"
                      fontSize="6"
                      className={styles.seatLabel}
                    >
                      {seatNumber}
                    </text>
                  </svg>
                </div>
              ))}
            </div>
            <Space direction="vertical" className={styles.sideColumn}>
              <Image
                fallback="data:image/png;base64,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"
                src={viaje?.response?.bus.foto}
                style={{
                  borderRadius: 10,
                }}
                alt="bus"
                width={300}
              />
              <Steps
                direction="vertical"
                className={styles.stepsTop}
                size="small"
                items={[
                  {
                    title: "Bus Cama",
                    status: `${
                      (viaje?.response?.bus.asientos ?? 0) > 40
                        ? "finish"
                        : "error"
                    }`,
                    description: "Indicador para asercion de bus cama",
                  },
                ]}
              />
              <Space direction="horizontal" className={styles.legendRow}>
                <Text
                  className={styles.legendText}
                  rootClassName={styles.legendItem}
                  type="success"
                >
                  <BorderOutlined />
                  Vendidos: {boletosVendidos?.response?.length}
                </Text>
                <Text
                  className={styles.legendText}
                  rootClassName={styles.legendItem}
                  type="warning"
                >
                  <BorderOutlined />
                  Reservados: {boletosReservados?.response?.length}
                </Text>
              </Space>
              <Space direction="vertical" className={styles.agencyLegend}>
                <Text
                  className={styles.legendText}
                  rootClassName={styles.legendItem}
                >
                  <BorderOutlined />
                  Agencia Huanta
                </Text>
                <Text
                  className={styles.legendText}
                  rootClassName={styles.legendItem}
                >
                  <BorderOutlined />
                  Agencia Ayacucho
                </Text>
                <Text
                  className={styles.legendText}
                  rootClassName={styles.legendItem}
                >
                  <BorderOutlined />
                  Agencia Huancayo
                </Text>
              </Space>
            </Space>
          </Space>
        </div>
      </Modal>
      <Modal
        title={
          <Title className={styles.titleLeft} level={4}>
            <div className={styles.titleRow}>
              <Space size={8}>
                <Text strong>Asiento</Text>
                <Text code>{selectedSeat}</Text>
              </Space>

              {selectedBoleto?.estado === "PAGADO" ? (
                <Space className={styles.mr8}>
                  <Button type="primary" onClick={handlePrint}>
                    Imprimir
                  </Button>
                  <EnviarBoleto
                    boletoId={selectedBoleto.id}
                    email={boletoSingle?.response?.pasajero_email}
                    telefono={boletoSingle?.response?.pasajero_telefono}
                  />
                  <Button
                    loading={isLoadingAnularBoleto}
                    danger
                    type="primary"
                    onClick={() =>
                      confirmDelete({
                        title: "Estás segur@ de anular este Boleto?",
                        onOk: () => {
                          if (selectedBoleto) {
                            void anularBoleto(selectedBoleto.id).then(() =>
                              setOpenRegister(false)
                            );
                          } else {
                            setOpenRegister(false);
                          }
                        },
                      })
                    }
                  >
                    Anular
                  </Button>
                </Space>
              ) : null}
            </div>
          </Title>
        }
        centered
        open={openRegister}
        onCancel={() => {
          setOpenRegister(false);
          form.resetFields();
          setPasajeroDNI("");
        }}
        width={selectedBoleto?.estado === "PAGADO" ? 600 : 370}
        footer={null}
      >
        {selectedBoleto?.estado === "PAGADO" ? (
          <>
            <TravelTicketDetails id={selectedBoleto?.id} />
            <div ref={ref} className={styles.printTarget}>
              <TravelTicketPrint id={selectedBoleto?.id} />
            </div>
          </>
        ) : (
          <Form
            layout="vertical"
            form={form}
            name="registrar-pasaje"
            // eslint-disable-next-line @typescript-eslint/no-misused-promises
            onFinish={onFinish}
            style={{ width: 320 }}
          >
            <Form.Item
              name="pasajero_dni"
              label="DNI"
              rules={[
                {
                  required: true,
                  message: "Por favor ingrese el DNI del pasajero",
                },
                {
                  pattern: /^[0-9]+(\.[0-9]+)?$/,
                  message: "Solo valores numéricos",
                },
              ]}
              validateStatus={
                errorValidacionDNI
                  ? "error"
                  : reniecResponse
                  ? "success"
                  : "validating"
              }
              help={
                form.getFieldValue("pasajero_dni") ===
                "" ? null : reniecResponse?.status === "error" ? (
                  "El DNI no existe"
                ) : reniecResponse?.status === "success" ? (
                  <Text>
                    {reniecResponse.data?.nombres}{" "}
                    {reniecResponse.data?.apellidoPaterno}{" "}
                    {reniecResponse.data?.apellidoMaterno}
                  </Text>
                ) : (
                  ""
                )
              }
            >
              <Input
                onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
                  const dni = event.target.value;
                  setPasajeroDNI(dni);
                }}
                style={{
                  width: 320,
                }}
                value={pasajeroDNI}
                type="number"
                maxLength={8}
                className={styles.full}
              />
            </Form.Item>

            <Form.Item
              name="pasajero_email"
              label="Correo del pasajero"
              rules={[{ type: "email", message: "Correo inválido" }]}
            >
              <Input
                style={{ width: 320 }}
                maxLength={254}
                placeholder="opcional"
              />
            </Form.Item>

            <Form.Item
              name="pasajero_telefono"
              label="Celular del pasajero"
              // 9 dígitos: el E.164 con `+51` lo arma `db.ts` al guardar.
              normalize={(valor: string) => valor.replace(/\D/g, "")}
              rules={[
                {
                  pattern: /^9\d{8}$/,
                  message: "El celular debe tener 9 dígitos y empezar con 9",
                },
              ]}
            >
              <Input
                addonBefore={<PhoneOutlined />}
                style={{ width: 320 }}
                maxLength={9}
                placeholder="opcional"
              />
            </Form.Item>

            <Space>
              <Form.Item
                name="destino"
                label="Destino"
                rules={[{ required: true, message: "Requerido" }]}
              >
                <Select style={{ width: 120 }}>
                  <Select.Option value={viaje?.response?.ruta?.ciudad_destino}>
                    {viaje?.response?.ruta?.ciudad_destino}
                  </Select.Option>
                  <Select.Option value="Huanta">Huanta</Select.Option>
                  <Select.Option value="Izquchaca">Izquchaca</Select.Option>
                  <Select.Option value="Mayocc">Mayocc</Select.Option>
                  <Select.Option value="Anco">Anco</Select.Option>
                </Select>
              </Form.Item>
              <Form.Item
                name="precio"
                label="Precio"
                rules={[{ required: true, message: "Requerido" }]}
              >
                <Select
                  style={{ width: 80 }}
                  loading={isLoadingViaje}
                  allowClear
                >
                  {(viaje?.response?.tarifas ?? []).map(
                    (tarifa: number, index: number) => (
                      <Select.Option key={index} value={tarifa}>
                        {tarifa}
                      </Select.Option>
                    )
                  )}
                </Select>
              </Form.Item>
              <Form.Item name="estado" label="Operación">
                <Select
                  status={
                    boletoSingle?.response?.estado === "RESERVADO"
                      ? "error"
                      : undefined
                  }
                  style={{ width: 100 }}
                  value={boletoStatus}
                  onChange={(value) => {
                    setBoletoStatus(value as BoletoEstado);
                  }}
                >
                  <Select.Option value="PAGADO">Venta</Select.Option>
                  <Select.Option value="RESERVADO">Reserva</Select.Option>
                </Select>
              </Form.Item>
            </Space>
            <Form.Item name="metodo_pago">
              <Radio.Group
                defaultValue={
                  selectedBoleto?.metodo_pago
                    ? selectedBoleto?.metodo_pago
                    : "Efectivo"
                }
              >
                <Radio value="Efectivo">Efectivo</Radio>
                <Radio value="Yape">Yape</Radio>
                <Radio value="IzyPay">IzyPay</Radio>
              </Radio.Group>
            </Form.Item>

            <Space className={styles.end}>
              <Button
                htmlType="submit"
                type="primary"
                loading={isLoading || isLoadingUpdateBoleto}
                disabled={reniecResponse?.status === "error"}
              >
                {selectedBoleto ? "Guardar Cambios" : "Registrar"}
              </Button>
              {selectedBoleto && (
                <Button
                  loading={isLoadingAnularBoleto}
                  onClick={
                    selectedBoleto
                      ? async () => {
                          await anularBoleto(selectedBoleto?.id);
                          setOpenRegister(false);
                        }
                      : () => setOpenRegister(false)
                  }
                  danger
                  type="primary"
                >
                  Anular
                </Button>
              )}
            </Space>
          </Form>
        )}
      </Modal>
    </div>
  );
};
