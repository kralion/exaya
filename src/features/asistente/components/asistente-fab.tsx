import { FloatButton } from "antd";
import { Sparkles } from "lucide-react";

export function AsistenteFab({ onClick }: { onClick: () => void }) {
  return (
    <FloatButton
      type="primary"
      icon={<Sparkles size={20} />}
      tooltip="Asistente"
      onClick={onClick}
    />
  );
}
