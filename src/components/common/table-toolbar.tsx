import { Input, Space } from "antd";
import type { ReactNode } from "react";

type TableToolbarProps = {
  searchPlaceholder?: string;
  onSearch?: (value: string) => void;
  actions?: ReactNode;
};

export function TableToolbar({
  searchPlaceholder = "Buscar",
  onSearch,
  actions,
}: TableToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {onSearch && (
        <Input.Search
          allowClear
          placeholder={searchPlaceholder}
          className="max-w-sm"
          onChange={(event) => onSearch(event.target.value)}
        />
      )}
      {actions && <Space className="ml-auto">{actions}</Space>}
    </div>
  );
}
