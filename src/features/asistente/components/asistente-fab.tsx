import { FloatButton } from "antd";
import { StarOutlined } from "@ant-design/icons";

export function AsistenteFab({ onClick }: { onClick: () => void }) {
  return (
    <FloatButton
      type="primary"
      icon={<StarOutlined />}
      tooltip="Asistente"
      onClick={onClick}
    />
  );
}
