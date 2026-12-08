import { FloatButton } from "antd";
import { Headset } from "lucide-react";

export function SoporteFab({ onClick }: { onClick: () => void }) {
  return (
    <FloatButton
      type="primary"
      icon={<Headset size={20} />}
      tooltip="Soporte"
      onClick={onClick}
    />
  );
}
