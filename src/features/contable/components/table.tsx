import { useViajes } from "@/shared/api/viajes/queries";
import type { ContableResumenRow } from "@/shared/api/viajes/types";
import { DataTable } from "@/components/common/data-table";
import type { ColumnsType } from "antd/es/table";
import type { AnyObject } from "antd/lib/_util/type";
import { FilterOutlined } from "@ant-design/icons";
import { splitIgv, formatoMoneda } from "@/lib/contable/igv";

export default function TableContable() {
  const { data: contables, isLoading } = useViajes();

  const rutasUnicas = Array.from(
    new Set(
      ((contables?.response as ContableResumenRow[]) || []).map(
        (c) => `${c.ruta_ciudad_origen} - ${c.ruta_ciudad_destino}`
      )
    )
  );

  const filterItems = rutasUnicas.map((ruta) => ({
    text: ruta,
    value: ruta,
  }));

  const columns: ColumnsType = [
    {
      title: "Ruta",
      dataIndex: "ruta_ciudad_origen",
      responsive: ["lg"],

      key: "ruta",
      filters: filterItems,
      filterOnClose: true,
      filterIcon: <FilterOutlined />,
      width: "25%",
      render: (_, record: AnyObject) =>
        `${(record as ContableResumenRow).ruta_ciudad_origen} - ${
          (record as ContableResumenRow).ruta_ciudad_destino
        }`,
      onFilter: (value, record: AnyObject) =>
        `${(record as ContableResumenRow).ruta_ciudad_origen} - ${
          (record as ContableResumenRow).ruta_ciudad_destino
        }`.includes(value as string),
    },

    {
      title: "Viaje",
      key: "viaje",
      dataIndex: "salida",
      render: (salida: string) => {
        const currentSalida = new Date(salida);
        const time = currentSalida.toLocaleTimeString("es-PE", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        });
        const date = currentSalida.toLocaleDateString("es-PE", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        });
        return `${date} - ${time}`;
      },
    },
    {
      title: "Bus",
      dataIndex: "bus_placa",
      responsive: ["lg"],
      key: "bus",
    },
    {
      title: "# boletos",
      dataIndex: "boletos_count",
      responsive: ["lg"],

      key: "boletos_count",
    },
    {
      title: "# encomiendas",
      dataIndex: "encomiendas_count",
      responsive: ["lg"],

      key: "encomiendas_count",
    },

    {
      title: "S/. Boletas",
      dataIndex: "boletos_total",
      key: "boletos_total",
    },
    {
      title: "S/. Encomiendas",
      dataIndex: "encomiendas_total",
      key: "encomiendas_total",
    },
    {
      title: "IGV",
      key: "igv",
      render: (_, record: AnyObject) => {
        const { igv } = splitIgv(
          (record as ContableResumenRow).total_income
        );
        return formatoMoneda(igv);
      },
    },
    {
      title: "Total",
      key: "total",
      render: (_, record: AnyObject) => {
        const totalIncome = (record as ContableResumenRow).total_income;
        const { base, igv } = splitIgv(totalIncome);
        return formatoMoneda(base + igv);
      },
    },
  ];
  return (
    <DataTable
      loading={isLoading}
      columns={columns}
      dataSource={contables?.response as AnyObject[]}
    />
  );
}
