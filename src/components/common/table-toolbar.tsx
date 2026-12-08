import { Input, Space } from "antd";
import type { ReactNode } from "react";
import styles from "./table-toolbar.module.css";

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
    <div className={styles.toolbar}>
      {onSearch && (
        <Input.Search
          allowClear
          placeholder={searchPlaceholder}
          className={styles.search}
          onChange={(event) => onSearch(event.target.value)}
        />
      )}
      {actions && <Space className={styles.actions}>{actions}</Space>}
    </div>
  );
}
