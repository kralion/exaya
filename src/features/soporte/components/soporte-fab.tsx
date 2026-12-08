import { FloatButton } from "antd";
import { CustomerServiceOutlined } from "@ant-design/icons";

export function SoporteFab({ onClick }: { onClick: () => void }) {
  return (
    <FloatButton
      type="primary"
      icon={<CustomerServiceOutlined />}
      tooltip="Soporte"
      onClick={onClick}
    />
  );
}
