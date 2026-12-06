import { api } from "@/utils/api";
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
    dataIndex: "pasajeroNombres",
    key: "nombres",
    render: (pasajeroNombres: string) => capitalizeFirstLetter(pasajeroNombres),
  },
  {
    title: "Apellidos",
    dataIndex: "pasajeroApellidos",
    key: "apellidos",
    render: (pasajeroApellidos: string) =>
      capitalizeFirstLetter(pasajeroApellidos),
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

export function PasajerosManifiestoTable({ viajeId }: { viajeId: string }) {
  const { data: pasajeros, isLoading } =
    api.pasajes.getBoletosByViajeId.useQuery({
      id: viajeId,
    });
  interface Pasajero {
    pasajeroNombres: string;
    pasajeroApellidos: string;
    asiento: number;
    precio: number;
    estado: BoletoEstado;
  }

  interface PasajerosResponse {
    response: Pasajero[];
  }

  const filteredPasajeros = (pasajeros as PasajerosResponse)?.response?.filter(
    (pasajero: Pasajero) => pasajero.estado === ("PAGADO" as BoletoEstado)
  );
  return (
    <DataTable
      loading={isLoading}
      columns={columns}
      dataSource={filteredPasajeros}
    />
  );
}
