import { useMessageStore } from "@/stores/message-store";
import {
  Avatar,
  Button,
  Card,
  Drawer,
  Flex,
  Grid,
  Input,
  Spin,
  Typography,
  theme,
} from "antd";
import { SendOutlined, DeleteOutlined } from "@ant-design/icons";
import { useEffect, useRef, useState } from "react";
import styles from "./asistente-sheet.module.css";

const { Text } = Typography;

const ejemplos = [
  "Generar boleto para el asiento 7 para 74845147 el día 15/10/2023 a 50 soles en el turno de las 20:30",
  "Registrar el asiento 23 para 74845147 el día 15/10/2023 a 50 soles en el turno de las 20:30",
];

const BIENVENIDA =
  "Hola, soy tu asistente. Escribe la operación que necesitas y la preparo por ti.";

type Mensaje = {
  id: number;
  autor: "usuario" | "asistente";
  contenido: string;
  pendiente?: boolean;
};

export function AsistenteSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const openMessage = useMessageStore((state) => state.openMessage);
  const screens = Grid.useBreakpoint();
  const { token } = theme.useToken();
  const [texto, setTexto] = useState("");
  const [generating, setGenerating] = useState(false);
  const [mensajes, setMensajes] = useState<Mensaje[]>([
    { id: 0, autor: "asistente", contenido: BIENVENIDA },
  ]);
  const siguienteId = useRef(1);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (temporizador.current) clearTimeout(temporizador.current);
    };
  }, []);

  const agregarMensaje = (mensaje: Omit<Mensaje, "id">) => {
    const id = siguienteId.current;
    siguienteId.current += 1;
    setMensajes((prev) => [...prev, { ...mensaje, id }]);
    return id;
  };

  //TODO: Implementar la lógica de generación de boleto con manejador de errores para cuando el input no sea válido o no se pueda generar el boleto por cuestiones de lógica de negocio o de validación Ej. "No se puede generar un boleto para un asiento que ya está ocupado", etc.
  const handleGenerate = (solicitud: string) => {
    const consulta = solicitud.trim();
    if (!consulta) {
      openMessage({
        content: "Escribe tu solicitud",
        type: "warning",
        duration: 2,
      });
      return;
    }

    setTexto("");
    agregarMensaje({ autor: "usuario", contenido: consulta });
    const pendienteId = agregarMensaje({
      autor: "asistente",
      contenido: "",
      pendiente: true,
    });
    setGenerating(true);

    temporizador.current = setTimeout(() => {
      setMensajes((prev) =>
        prev.map((mensaje) =>
          mensaje.id === pendienteId
            ? { ...mensaje, contenido: "Operación exitosa", pendiente: false }
            : mensaje
        )
      );
      setGenerating(false);
      openMessage({
        content: "Operación exitosa",
        type: "success",
        duration: 3,
      });
    }, 3000);
  };

  const reiniciar = () => {
    if (temporizador.current) clearTimeout(temporizador.current);
    siguienteId.current = 1;
    setGenerating(false);
    setTexto("");
    setMensajes([{ id: 0, autor: "asistente", contenido: BIENVENIDA }]);
  };

  return (
    <Drawer
      placement="right"
      open={open}
      onClose={onClose}
      width={screens.md ? 420 : "100%"}
      title={
        <Flex align="center" gap={12}>
          <Avatar icon={<SendOutlined />} />
          <Flex vertical>
            <Text strong>Asistente Exaya</Text>
            <Text type="secondary" className={styles.caption}>
              Boletos y encomiendas con IA
            </Text>
          </Flex>
        </Flex>
      }
      extra={
        mensajes.length > 1 ? (
          <Button
            type="text"
            aria-label="Nueva conversación"
            icon={<DeleteOutlined />} 
            onClick={reiniciar}
          />
        ) : null
      }
      styles={{
        body: { padding: 0, display: "flex", flexDirection: "column" },
      }}
    >
      <Flex vertical className={styles.body}>
        <div className={styles.messages}>
          <Flex vertical gap={12}>
            {mensajes.map((mensaje) => (
              <Flex
                key={mensaje.id}
                justify={
                  mensaje.autor === "usuario" ? "flex-end" : "flex-start"
                }
              >
                <Card
                  size="small"
                  className={styles.bubble}
                  styles={{ body: { padding: "8px 12px" } }}
                >
                  <Flex align="center" gap={8}>
                    {mensaje.autor === "asistente" && (
                      <Avatar size={20} icon={<SendOutlined />} />
                    )}
                    {mensaje.pendiente ? (
                      <>
                        <Spin size="small" />
                        <Text type="secondary">Preparando…</Text>
                      </>
                    ) : (
                      <Text>{mensaje.contenido}</Text>
                    )}
                  </Flex>
                </Card>
              </Flex>
            ))}

            {mensajes.length === 1 && (
              <Flex vertical gap={8}>
                <Text type="secondary">Prueba con:</Text>
                {ejemplos.map((ejemplo) => (
                  <Button
                    key={ejemplo}
                    type="dashed"
                    className={styles.example}
                    onClick={() => setTexto(ejemplo)}
                  >
                    {ejemplo}
                  </Button>
                ))}
              </Flex>
            )}
          </Flex>
        </div>

        <div
          className={styles.composer}
          style={{ borderColor: token.colorBorderSecondary }}
        >
          <Flex vertical gap={8}>
            <Input.TextArea
              value={texto}
              onChange={(event) => setTexto(event.target.value)}
              onPressEnter={(event) => {
                if (!event.shiftKey) {
                  event.preventDefault();
                  handleGenerate(texto);
                }
              }}
              placeholder="Escribe tu solicitud. Enter para enviar, Shift + Enter para una nueva línea."
              autoSize={{ minRows: 2, maxRows: 4 }}
              maxLength={500}
              allowClear
              disabled={generating}
            />
            <Flex gap={8}>
              <Button
                type="primary"
                block
                loading={generating}
                icon={<SendOutlined />}
                onClick={() => handleGenerate(texto)}
              >
                Generar
              </Button>
            </Flex>

          </Flex>
        </div>
      </Flex>
    </Drawer>
  );
}
