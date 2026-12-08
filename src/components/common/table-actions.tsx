import { Button, Dropdown, type MenuProps } from "antd";
import { MoreHorizontal } from "lucide-react";

export function TableActions({ items }: { items: MenuProps["items"] }) {
  return (
    <Dropdown menu={{ items }} trigger={["click"]} placement="bottomRight">
      <Button
        icon={<MoreHorizontal size={16} />}
        title="Acciones"
        aria-label="Acciones"
      />
    </Dropdown>
  );
}
