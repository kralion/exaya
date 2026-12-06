import { useMessageContext } from "@/context/MessageContext";
import { Button, Drawer, Flex, Input } from "antd";
import { Mic, MicOff, Sparkles } from "lucide-react";
import { useState } from "react";
import { useAudioRecorder } from "react-audio-voice-recorder";

const ejemplos = [
  "Generar boleto para el asiento 7 para 74845147 el día 15/10/2023 a 50 soles en el turno de las 20:30",
  "Registrar el asiento 23 para 74845147 el día 15/10/2023 a 50 soles en el turno de las 20:30",
];

export function AsistenteSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { openMessage } = useMessageContext();
  const [texto, setTexto] = useState("");
  const [generating, setGenerating] = useState(false);
  const { startRecording, stopRecording, isRecording } = useAudioRecorder();

  //TODO: Implementar la lógica de generación de boleto con manejador de errores para cuando el input (audio o texto) no sea válido o no se pueda generar el boleto por cuestiones de lógica de negocio o de validación Ej. "No se puede generar un boleto para un asiento que ya está ocupado", etc.
  const handleGenerate = () => {
    setGenerating(true);
    setTimeout(() => {
      setGenerating(false);
      openMessage({
        content: "Operación exitosa",
        type: "success",
        duration: 3,
      });
    }, 3000);
  };

  const handleToggleRecording = () => {
    if (isRecording) {
      stopRecording();
      handleGenerate();
      return;
    }
    startRecording();
  };

  return (
    <Drawer title="Asistente" placement="bottom" open={open} onClose={onClose}>
      <Flex vertical gap={16}>
        <Flex gap={8}>
          <Input
            value={texto}
            onChange={(event) => setTexto(event.target.value)}
            onPressEnter={handleGenerate}
            placeholder="Escribe tu solicitud"
            allowClear
            autoFocus
          />
          <Button
            onClick={handleToggleRecording}
            icon={
              isRecording ? (
                <Mic className="animate-pulse" size={20} />
              ) : (
                <MicOff size={20} />
              )
            }
          />
        </Flex>
        {ejemplos.map((ejemplo) => (
          <Button
            key={ejemplo}
            type="link"
            className="h-auto whitespace-normal p-0 text-left"
            onClick={() => setTexto(ejemplo)}
          >
            {ejemplo}
          </Button>
        ))}
        <Button
          type="primary"
          icon={<Sparkles size={20} />}
          loading={generating}
          onClick={handleGenerate}
          block
        >
          Generar
        </Button>
      </Flex>
    </Drawer>
  );
}
