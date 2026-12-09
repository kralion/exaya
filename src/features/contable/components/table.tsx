import { useViajes } from "@/shared/api/viajes/queries";
import { Tag, Tooltip } from "antd";
import { DataTable } from "@/components/common/data-table";
import type { ColumnsType } from "antd/es/table";
import type { AnyObject } from "antd/lib/_util/type";
import { FilterOutlined } from "@ant-design/icons";
const IGV_RATE = 0.18;
interface Ruta {
  ciudad_origen: string;
  ciudad_destino: string;
}

interface IContable {
  ruta: Ruta;
}

export default function TableContable() {
  const { data: contables, isLoading } = useViajes();

  const filterItems = ((contables?.response as IContable[]) || []).map(
    (contable) => ({
      text: `${contable.ruta.ciudad_origen} - ${contable.ruta.ciudad_destino}`,
      value: `${contable.ruta.ciudad_origen} - ${contable.ruta.ciudad_destino}`,
    })
  );

  const columns: ColumnsType = [
    {
      title: "Ruta",
      dataIndex: "ruta",
      responsive: ["lg"],

      key: "ruta",
      filters: filterItems,
      filterOnClose: true,
      filterIcon: <FilterOutlined />,
      width: "25%",
      render: (ruta: { ciudad_origen: string; ciudad_destino: string }) =>
        `${ruta.ciudad_origen} - ${ruta.ciudad_destino}`,
      onFilter: (value, record: AnyObject) =>
        `${(record as IContable).ruta.ciudad_origen} - ${
          (record as IContable).ruta.ciudad_destino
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
      dataIndex: "bus",
      responsive: ["lg"],
      key: "bus",
      render: (bus: { placa: string }) => bus.placa,
    },
    {
      title: "NB",
      dataIndex: "boletos",
      responsive: ["lg"],

      key: "boletos",
      render: (boletos: { length: number }) => boletos.length,
    },
    {
      title: "NE",
      dataIndex: "encomiendas",
      responsive: ["lg"],

      key: "encomiendas",
      render: (encomiendas: { length: number }) => encomiendas.length,
    },

    {
      title: "MB",
      dataIndex: "boletos",
      key: "boletos",
      render: (boletos: { precio: number }[]) => {
        const total = boletos.reduce(
          (acc: number, boleto: { precio: number }) => acc + boleto.precio,
          0
        );
        return total;
      },
    },
    {
      title: "ME",
      dataIndex: "encomiendas",
      key: "encomiendas",
      render: (encomiendas: { precio: number }[]) => {
        const total = encomiendas.reduce(
          (acc: number, encomienda: { precio: number }) =>
            acc + encomienda.precio,
          0
        );
        return total;
      },
    },
    {
      title: "Total - IGV",
      key: "total",
      render: (record: {
        boletos: { precio: number }[];
        encomiendas: { precio: number }[];
      }) => {
        const totalBoletos = record.boletos.reduce(
          (acc: number, boleto: { precio: number }) => acc + boleto.precio,
          0
        );
        const totalEncomiendas = record.encomiendas.reduce(
          (acc: number, encomienda: { precio: number }) =>
            acc + encomienda.precio,
          0
        );
        const totalIncome = totalBoletos + totalEncomiendas;
        const igv = totalIncome * IGV_RATE;
        const totalIncomeWithIGV = totalIncome - igv;

        return (
          <Tooltip
            placement="top"
            title="Estará de rojo hasta alcanzar la meta"
          >
            <Tag
              color={
                totalIncomeWithIGV > 1000
                  ? "green"
                  : totalIncomeWithIGV > 800
                  ? "blue"
                  : "red"
              }
            >
              {totalIncomeWithIGV.toLocaleString("es-PE", {
                style: "currency",
                currency: "PEN",
              })}
            </Tag>
          </Tooltip>
        );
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
