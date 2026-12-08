import { Column } from "@ant-design/plots";

import EmptyCustomized from "@/components/common/empty";
import { useOcupacionHoy } from "@/features/dashboard/api/queries";

export function OcupacionChart() {
  const { data: ocupacion = [], isLoading } = useOcupacionHoy();

  if (isLoading) {
    return <div style={{ width: "100%", height: 320 }} />;
  }

  if (ocupacion.length === 0) {
    return <EmptyCustomized />;
  }

  return (
    <div style={{ width: "100%", height: 320 }}>
      <Column
        data={ocupacion}
        xField="viaje"
        yField="ocupacion"
        colorField="viaje"
        height={320}
        scale={{
          color: {
            range: ["#1677ff", "#52c41a", "#faad14", "#eb2f96"],
          },
        }}
        legend={false}
        yAxis={{
          title: { text: "Ocupación %" },
          min: 0,
          max: 100,
        }}
        label={{
          text: "ocupacion",
          style: { fill: "#000", fontSize: 12 },
        }}
        interaction={{
          tooltip: {
            marker: false,
            render: (_event: any, { title }: { title: any }) => {
              const viaje = ocupacion.find((item) => item.viaje === String(title));
              if (!viaje) return null;

              const detalles = [
                { label: "Total", value: viaje.total },
                { label: "Ocupados", value: viaje.ocupados },
                { label: "Disponibles", value: viaje.disponibles },
                { label: "Reservados", value: viaje.reservados },
              ];

              return (
                <div key={title}>
                  <h4>{title}</h4>
                  {detalles.map(({ label, value }) => (
                    <div
                      key={label}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 24,
                      }}
                    >
                      <span>{label}</span>
                      <strong>{value}</strong>
                    </div>
                  ))}
                </div>
              );
            },
          },
        }}
      />
    </div>
  );
}
