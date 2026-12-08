import { Area } from "@ant-design/plots";

import { useConteoBoletos7Dias } from "@/features/dashboard/api/queries";

export default function BoletosChart() {
  const { data: data = [], isLoading } = useConteoBoletos7Dias();

  if (isLoading) {
    return <div style={{ width: "100%", height: 320 }} />;
  }

  const config = {
    data,
    xField: "name",
    yField: "value",
    height: 320,
    interaction: {
      tooltip: {
        marker: false,
      },
    },
    style: {
      fill: "linear-gradient(-90deg, rgba(160, 217, 17, 0.6) 0%, rgba(160, 217, 17, 0) 100%)",
    },
    line: {
      style: {
        stroke: "#a0d911",
        lineWidth: 2,
      },
    },
    point: {
      sizeField: 4,
      style: {
        stroke: "#a0d911",
        fill: "#fff",
      },
    },
  };

  return (
    <div style={{ width: "100%", height: 320 }}>
      <Area {...config} />
    </div>
  );
}
