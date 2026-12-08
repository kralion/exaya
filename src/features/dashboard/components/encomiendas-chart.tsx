import { Area } from "@ant-design/plots";

import { useConteoEncomiendas7Dias } from "@/features/dashboard/api/queries";

export default function EncomiendasChart() {
  const { data: data = [], isLoading } = useConteoEncomiendas7Dias();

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
      fill: "linear-gradient(-90deg, rgba(250, 173, 20, 0.6) 0%, rgba(250, 173, 20, 0) 100%)",
    },
    line: {
      style: {
        stroke: "#faad14",
        lineWidth: 2,
      },
    },
    point: {
      sizeField: 4,
      style: {
        stroke: "#faad14",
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
