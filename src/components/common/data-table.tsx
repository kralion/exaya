import EmptyCustomized from "@/components/common/empty";
import { Skeleton, Table, type TableProps } from "antd";
import type { AnyObject } from "antd/es/_util/type";

type Pagination = Exclude<TableProps["pagination"], false | undefined>;

type DataTableProps<T extends AnyObject> = Omit<TableProps<T>, "loading"> & {
  loading: boolean;
};

const defaultPagination: Pagination = {
  position: ["bottomRight"],
  defaultPageSize: 10,
  showSizeChanger: true,
  pageSizeOptions: ["5", "10", "20", "50"],
};

export function DataTable<T extends AnyObject>({
  loading,
  pagination,
  locale,
  ...rest
}: DataTableProps<T>) {
  return (
    <Table<T>
      {...rest}
      loading={loading}
      pagination={
        pagination === false ? false : { ...defaultPagination, ...pagination }
      }
      locale={{
        emptyText: loading ? (
          <Skeleton active title={false} paragraph={{ rows: 3 }} />
        ) : (
          <EmptyCustomized />
        ),
        ...locale,
      }}
    />
  );
}
