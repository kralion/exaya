import { asAppError } from "@/lib/supabase/errors";
import { useSession } from "@/hooks/use-session";
import { useMessageStore } from "@/stores/message-store";
import {
  useDeleteViaje,
  useViajesPorFechaCompleto,
} from "@/shared/api/viajes/queries";
import { Space, Tag, Tooltip, Typography, theme } from "antd";
import type { ColumnsType } from "antd/es/table";
import type { Dayjs } from "dayjs";
import {
  CarOutlined,
  DeleteOutlined,
  EditOutlined,
  FilterOutlined,
} from "@ant-design/icons";
import { DataTable } from "@/components/common/data-table";
import { TableActions } from "@/components/common/table-actions";
import { confirmDelete } from "@/components/common/confirm-delete";
import { Manifiesto } from "./manifiesto";
import { MisBoletos } from "./mis-boletos-modal";
import { RegistrarPasajeModal } from "./registrar-pasaje-modal";
import { useNavigate } from "@tanstack/react-router";
import type { AnyObject } from "antd/es/_util/type";
import styles from "./boletos-table.module.css";

type Viaje = {
  ruta: {
    ciudadOrigen: string;
    ciudadDestino: string;
  };
  salida: string;
};

export function BoletosTable({
  dayQuery,
  setViajeIdToEdit,
  setIsModalOpen,
}: {
  dayQuery: Dayjs;
  setViajeIdToEdit: (id: string) => void;
  setIsModalOpen: (value: boolean) => void;
}) {
  const {
    data: viajes,
    refetch,
    isLoading,
  } = useViajesPorFechaCompleto(dayQuery.format("YYYY-MM-DD"));
  const deleteViajeMutation = useDeleteViaje();
  const openMessage = useMessageStore((state) => state.openMessage);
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

  const handleDeleteViaje = (id: string) => {
    deleteViajeMutation.mutate(
      { id },
      {
        onSuccess: (response) => {
          openMessage({
            content: response.message,
            duration: 3,
            type: "success",
          });
          void refetch();
        },
        onError: (error: unknown) => {
          openMessage({
            content: asAppError(error).message,
            duration: 3,
            type: "error",
          });
        },
      }
    );
  };

  const columns: ColumnsType = [
    {
      title: "Origen",
      dataIndex: "ruta",
      responsive: ["lg"],
      key: "origen",
      render: (ruta: { ciudadOrigen: string }) => ruta.ciudadOrigen,
      filterOnClose: true,
      filters: origenFilterItems,
      filterIcon: <FilterOutlined />,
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
      filterIcon: <FilterOutlined />,
      onFilter: (value, record: AnyObject) =>
        (record as Viaje).ruta?.ciudadDestino?.includes(value as string),
    },

    {
      title: "Salida",
      dataIndex: "salida",
      key: "horaSalida",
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
          <CarOutlined />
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
      title: "Acciones",
      key: "acciones",
      dataIndex: "id",
      render: (id: string, record: Viaje) => (
        <TableActions
          items={[
            {
              key: "boleto",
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
                    Registrar boleto
                  </Typography>
                </div>
              ),
            },
            {
              key: "encomienda",
              label: "Registrar encomienda",
              onClick: () =>
                void navigate({
                  to: "/encomiendas",
                  search: { viajeId: id, salida: record.salida },
                }),
            },
            {
              key: "manifiesto",
              label: <Manifiesto viajeId={id} />,
            },
            {
              key: "mis-boletos",
              label: <MisBoletos viajeId={id} />,
            },
            {
              key: "editar",
              label: "Editar viaje",
              icon: <EditOutlined />,
              onClick: () => {
                setViajeIdToEdit(id);
                setIsModalOpen(true);
              },
            },
            {
              key: "eliminar",
              label: "Eliminar viaje",
              icon: <DeleteOutlined />,
              danger: true,
              onClick: () =>
                confirmDelete({
                  title: "Estás segur@ de eliminar este viaje ?",
                  onOk: () => handleDeleteViaje(id),
                }),
            },
          ]}
        />
      ),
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
