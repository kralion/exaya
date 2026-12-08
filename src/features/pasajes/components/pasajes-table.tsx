import { useViajesPorFechaCompleto } from "@/shared/api/viajes/queries";
import { Button, Space, Tag, Tooltip, Typography, theme } from "antd";
import type { ColumnsType } from "antd/es/table";
import { type Dayjs } from "dayjs";
import { useSession } from "@/hooks/use-session";
import { Filter, Bus } from "lucide-react";
import { DataTable } from "@/components/common/data-table";
import { TableActions } from "@/components/common/table-actions";
import { ComprarPasajeModal } from "./comprar-pasaje-modal";
import { Manifiesto } from "./manifiesto";
import { MisBoletos } from "./mis-boletos-modal";
import { RegistrarPasajeModal } from "./registrar-pasaje-modal";
import { useNavigate } from "@tanstack/react-router";
import type { AnyObject } from "antd/es/_util/type";
import styles from "./pasajes-table.module.css";
type Viaje = {
  ruta: {
    ciudadOrigen: string;
    ciudadDestino: string;
  };
};

export function PasajesTable({ dayQuery }: { dayQuery: Dayjs }) {
  const { data: viajes, isLoading } = useViajesPorFechaCompleto(
    dayQuery.format("YYYY-MM-DD")
  );
  const navigate = useNavigate();
  const { data: session } = useSession();
  const { token } = theme.useToken();
  const origenFilterItems = ((viajes?.response as Viaje[]) || [])
    .map((viaje) => ({
      text: viaje.ruta.ciudadOrigen,
      value: viaje.ruta.ciudadOrigen,
    }))
    .filter(
      (viaje, index, self) =>
        index ===
        self.findIndex((v) => v.text === viaje.text && v.value === viaje.value)
    );

  const destinoFilterItems = ((viajes?.response as Viaje[]) || [])
    .map((viaje) => ({
      text: viaje.ruta.ciudadDestino,
      value: viaje.ruta.ciudadDestino,
    }))
    .filter(
      (viaje, index, self) =>
        index ===
        self.findIndex((v) => v.text === viaje.text && v.value === viaje.value)
    );
  const columns: ColumnsType = [
    {
      title: "Origen",
      dataIndex: "ruta",
      responsive: ["lg"],
      key: "origen",
      render: (ruta: { ciudadOrigen: string }) => ruta.ciudadOrigen,
      filterOnClose: true,
      filters: origenFilterItems,
      filterIcon: <Filter size={16} />,
      onFilter: (value, record: AnyObject) =>
        (record as Viaje).ruta.ciudadOrigen.includes(value as string),
    },
    {
      title: "Destino",
      dataIndex: "ruta",
      key: "destino",
      render: (ruta: { ciudadDestino: string }) => ruta.ciudadDestino,
      filterOnClose: true,
      filters: destinoFilterItems,
      filterIcon: <Filter size={16} />,
      onFilter: (value, record: AnyObject) =>
        (record as Viaje).ruta?.ciudadDestino?.includes(value as string),
    },

    {
      title: "Salida",
      dataIndex: "salida",
      key: "horaSalida",
      // sorter: {
      //   compare: (
      //     a: {
      //       salida: string;
      //     },
      //     b: {
      //       salida: string;
      //     }
      //   ) => {
      //     const dateA = new Date(a.salida);
      //     const dateB = new Date(b.salida);
      //     return dateA.getTime() - dateB.getTime();
      //   },
      // },
      render: (salida: string) => {
        const salidaFormatted = new Date(salida);
        return (
          <Tag>
            {salidaFormatted.toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </Tag>
        );
      },
    },
    {
      title: "Placa",
      dataIndex: "bus",
      responsive: ["lg"],

      key: "placaBus",
      render: (bus: { placa: string }) => (
        <Tooltip className={styles.pointer} title={bus.placa}>
          <Bus
            strokeWidth={1}
            size={25}
            style={{ color: token.colorTextSecondary }}
          />
        </Tooltip>
      ),
    },
    {
      title: session ? "Tarifas" : "Precio",
      key: "tarifas",
      dataIndex: "tarifas",
      responsive: ["lg"],
      render: (tarifas: number[]) => {
        const tarifaClassified = tarifas.map((tarifa) => {
          if (tarifa <= 20) return "orange-inverse";
          if (tarifa <= 40) return "blue-inverse";
          if (tarifa <= 60) return "green-inverse";
          return "red";
        });
        const tarifaGeneral = tarifas[0];
        return session ? (
          tarifas.map((tarifa, index) => (
            <Tag key={index} color={tarifaClassified[index]}>
              {tarifa.toLocaleString("es-PE", {
                style: "currency",
                currency: "PEN",
              })}
            </Tag>
          ))
        ) : (
          <Tag key="precio" color="green-inverse">
            {tarifaGeneral?.toLocaleString("es-PE", {
              style: "currency",
              currency: "PEN",
            })}
          </Tag>
        );
      },
    },
    {
      title: "",
      key: "acciones",
      dataIndex: "id",
      render: (id: string) => {
        const items = [
          {
            key: "1",
            label: (
              <div>
                <RegistrarPasajeModal viajeId={id} />
                <Typography
                  className={styles.hiddenOnDesktop}
                  onClick={() =>
                    void navigate({
                      to: "/viaje/$viajeId",
                      params: { viajeId: id },
                    })
                  }
                >
                  Asientos
                </Typography>
              </div>
            ),
          },
          {
            key: "2",
            label: <Manifiesto viajeId={id} />,
          },
          {
            key: "3",
            label: <MisBoletos viajeId={id} />,
          },
        ];

        return session ? (
          <TableActions items={items} />
        ) : (
          <div>
            <Button
              type="primary"
              className={styles.hiddenOnDesktop}
              onClick={() =>
                void navigate({
                  to: "/boletos/viaje/$viajeId",
                  params: { viajeId: id },
                })
              }
            >
              Ver
            </Button>
            <ComprarPasajeModal viajeId={id} />
          </div>
        );
      },
    },
  ];
  return (
    <DataTable
      expandable={{
        expandedRowRender: (record: {
          salida: string;
          bus: { asientos: number };
          boletos: any[];
        }) => (
          <Space className={styles.statsRow}>
            <Space>
              <Typography.Text type="secondary" className={styles.labelSmallLg}>
                Salida
              </Typography.Text>
              <Typography.Text className={styles.value}>
                {new Date(record.salida).toLocaleDateString()}
              </Typography.Text>
            </Space>
            <Space>
              <Typography.Text type="secondary" className={styles.labelSmallLg}>
                Asientos
              </Typography.Text>
              <Typography.Text className={styles.value}>
                {record.bus.asientos}
              </Typography.Text>
            </Space>

            <Space>
              <Typography.Text type="secondary" className={styles.labelWide}>
                Ocupados
              </Typography.Text>
              <Typography.Text className={styles.value}>
                {record.boletos.length}
              </Typography.Text>
            </Space>
          </Space>
        ),
      }}
      pagination={false}
      className={styles.table}
      style={{ borderColor: token.colorBorderSecondary }}
      loading={isLoading}
      columns={columns as any}
      dataSource={viajes?.response}
    />
  );
}
