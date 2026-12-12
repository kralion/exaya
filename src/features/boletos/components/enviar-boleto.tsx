import { asAppError } from "@/lib/supabase/errors";
import {
  useCanalesEntrega,
  useEnviarBoleto,
  useEnviarWhatsapp,
  useEntregasBoleto,
} from "@/shared/api/entregas/queries";
import { entregaAviso } from "@/shared/api/entregas/services";
import type { CanalEntrega, EntregaRow } from "@/shared/api/entregas/types";
import { useMessageStore } from "@/stores/message-store";
import { PhoneOutlined } from "@ant-design/icons";
import { Button, Input, Modal, Space, Tag, Typography } from "antd";
import type React from "react";
import { useState } from "react";

const { Text } = Typography;

const CELULAR = /^9\d{8}$/;
const CORREO = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

/** Lo que cada canal necesita del pasajero y cómo se pide cuando falta. */
const CAMPOS: Record<
  CanalEntrega,
  {
    boton: string;
    titulo: string;
    aviso: string;
    tipo: "email" | "tel";
    patron: RegExp;
    placeholder: string;
    maxLength: number;
  }
> = {
  EMAIL: {
    boton: "Enviar por email",
    titulo: "Correo del pasajero",
    aviso: "Este boleto no tiene correo: se guardará para el próximo envío.",
    tipo: "email",
    patron: CORREO,
    placeholder: "pasajero@correo.com",
    maxLength: 254,
  },
  WHATSAPP: {
    boton: "Enviar por WhatsApp",
    titulo: "Celular del pasajero",
    aviso: "Este boleto no tiene celular: se guardará para el próximo envío.",
    tipo: "tel",
    patron: CELULAR,
    placeholder: "987654321",
    maxLength: 9,
  },
};

/** El dato que ya tiene el boleto; el celular, sin el `+51` que guarda el CHECK. */
const conocidoDe = (
  canal: CanalEntrega,
  email: string | null | undefined,
  telefono: string | null | undefined
) =>
  canal === "WHATSAPP"
    ? (telefono ?? "").replace(/\D/g, "").slice(-9)
    : (email ?? "").trim();

const yaSalio = (ultima: EntregaRow | undefined) =>
  ultima?.estado === "ENVIADO" || ultima?.estado === "ENTREGADO";

const paraReintentar = (ultima: EntregaRow | undefined) =>
  ultima?.estado === "FALLIDO" || ultima?.estado === "DESCONOCIDO";

/**
 * Envío del boleto al pasajero, al lado de Imprimir / Anular.
 *
 * Los canales los decide el servidor (`GET /api/entregas/canales`): si el correo
 * o el WhatsApp no están configurados, el botón no aparece. Cuando el boleto no
 * tiene el dato que el canal necesita se pide aquí, y el servidor lo guarda en el
 * boleto para el siguiente envío.
 *
 * Las reglas (estado del boleto, idempotencia, reenvío) las decide el endpoint:
 * el componente sólo muestra el resultado y ofrece reintentar.
 */
export const EnviarBoleto = ({
  boletoId,
  email,
  telefono,
}: {
  boletoId: number;
  email?: string | null;
  telefono?: string | null;
}) => {
  const openMessage = useMessageStore((state) => state.openMessage);
  const { data: canales } = useCanalesEntrega();
  const { data: entregas } = useEntregasBoleto(boletoId);
  const correo = useEnviarBoleto();
  const whatsapp = useEnviarWhatsapp();
  // El canal cuyo dato falta: su campo es el que pide el modal.
  const [pidiendo, setPidiendo] = useState<CanalEntrega | null>(null);
  const [dato, setDato] = useState("");

  const habilitados = canales ?? [];

  const ultimaDe = (canal: CanalEntrega): EntregaRow | undefined =>
    entregas?.find((row) => row.canal === canal);

  async function enviarA(
    canal: CanalEntrega,
    destinatario: string,
    reenviar: boolean
  ) {
    try {
      const response =
        canal === "WHATSAPP"
          ? await whatsapp.mutateAsync({
              boletoId,
              telefono: destinatario,
              reenviar,
            })
          : await correo.mutateAsync({
              boletoId,
              email: destinatario,
              reenviar,
            });

      openMessage({ content: response.message, type: "success", duration: 3 });
      setPidiendo(null);
    } catch (error) {
      openMessage({
        content: asAppError(error).message,
        type: "warning",
        duration: 4,
      });
    }
  }

  if (!habilitados.length) {
    return null;
  }

  const handleEnviar = (canal: CanalEntrega) => {
    const conocido = conocidoDe(canal, email, telefono);
    if (conocido) {
      void enviarA(canal, conocido, false);
      return;
    }
    setDato("");
    setPidiendo(canal);
  };

  const handlePedido = () => {
    if (!pidiendo) return;
    const valor = dato.trim();
    if (CAMPOS[pidiendo].patron.test(valor)) {
      void enviarA(pidiendo, valor, false);
    }
  };

  const campo = pidiendo ? CAMPOS[pidiendo] : null;

  return (
    <Space size={8} wrap>
      {habilitados.map((canal) => {
        const ultima = ultimaDe(canal);
        const aviso = entregaAviso(ultima);
        const cargando =
          canal === "WHATSAPP" ? whatsapp.isLoading : correo.isLoading;
        // Un doble clic no duplica: la fila PENDIENTE responde 409.
        const enCurso = ultima?.estado === "PENDIENTE";
        const conocido = conocidoDe(canal, email, telefono);

        return (
          <Space size={8} key={canal}>
            <Button
              type="primary"
              loading={cargando}
              disabled={enCurso}
              onClick={() => handleEnviar(canal)}
            >
              {paraReintentar(ultima) ? "Reintentar" : CAMPOS[canal].boton}
            </Button>
            {yaSalio(ultima) ? (
              <Button
                loading={cargando}
                disabled={enCurso}
                onClick={() =>
                  void enviarA(
                    canal,
                    conocido || (ultima?.destinatario ?? ""),
                    true
                  )
                }
              >
                Reenviar
              </Button>
            ) : null}
            {aviso ? <Tag color={aviso.color}>{aviso.texto}</Tag> : null}
          </Space>
        );
      })}
      <Modal
        title={campo?.titulo}
        centered
        open={pidiendo !== null}
        okText="Enviar"
        cancelText="Cancelar"
        confirmLoading={correo.isLoading || whatsapp.isLoading}
        okButtonProps={{ disabled: !campo?.patron.test(dato.trim()) }}
        onCancel={() => setPidiendo(null)}
        onOk={handlePedido}
      >
        <Space direction="vertical" size={8}>
          <Text type="secondary">{campo?.aviso}</Text>
          <Input
            type={campo?.tipo}
            maxLength={campo?.maxLength}
            placeholder={campo?.placeholder}
            addonBefore={
              pidiendo === "WHATSAPP" ? <PhoneOutlined /> : undefined
            }
            value={dato}
            onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
              setDato(
                pidiendo === "WHATSAPP"
                  ? event.target.value.replace(/\D/g, "")
                  : event.target.value
              )
            }
            onPressEnter={handlePedido}
          />
        </Space>
      </Modal>
    </Space>
  );
};
