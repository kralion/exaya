import { Button, Dropdown, type MenuProps } from "antd";
import { EllipsisOutlined } from "@ant-design/icons";

export function TableActions({ items }: { items: MenuProps["items"] }) {
  return (
    <Dropdown menu={{ items }} trigger={["click"]} placement="bottomRight">
      <Button
        variant="text"
        icon={<EllipsisOutlined />}
        title="Acciones"
        aria-label="Acciones"
      />
    </Dropdown>
  );
}
