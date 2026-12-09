import { useBoletosPorViajeId } from "@/shared/api/boletos/queries";

import { Tag } from "antd";
import { DataTable } from "@/components/common/data-table";
import type { ColumnsType } from "antd/es/table";

type BoletoEstado = "DISPONIBLE" | "RESERVADO" | "PAGADO";

function capitalizeFirstLetter(string: string | undefined) {
  if (string === undefined) {
    return "";
  }
  return string
    .toLowerCase()
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

const columns: ColumnsType = [
  {
    title: "Nombres ",
    dataIndex: "pasajero_nombres",
    key: "nombres",
    render: (pasajero_nombres: string) => capitalizeFirstLetter(pasajero_nombres),
  },
  {
    title: "Apellidos",
    dataIndex: "pasajero_apellidos",
    key: "apellidos",
    render: (pasajero_apellidos: string) =>
      capitalizeFirstLetter(pasajero_apellidos),
  },
  {
    title: "N° Asiento ",
    dataIndex: "asiento",
    key: "asiento",
  },
  {
    title: "Precio",
    dataIndex: "precio",
    key: "precio",
    render: (precio: number) => (
      <Tag>
        {precio.toLocaleString("es-PE", {
          style: "currency",
          currency: "PEN",
        })}
      </Tag>
    ),
  },
];

export function PasajerosManifiestoTable({ viajeId }: { viajeId: number }) {
  const { data: pasajeros, isLoading } = useBoletosPorViajeId(viajeId);
  interface Pasajero {
    pasajero_nombres: string;
    pasajero_apellidos: string;
    asiento: number;
    precio: number;
    estado: BoletoEstado;
  }

  const filteredPasajeros = pasajeros?.filter(
    (pasajero) => pasajero.estado === ("PAGADO" as BoletoEstado)
  );
  return (
    <DataTable
      loading={isLoading}
      columns={columns}
      dataSource={filteredPasajeros}
    />
  );
}
