import { BusesInformacion } from "./components/buses-info";
import { ConductoresInformacion } from "./components/conductores-info-steps";
import { Tabs, Typography } from "antd";

export function BusConductor() {
  return (
    <div className="space-y-4">
      <Typography.Title level={3}>Bus y conductor</Typography.Title>
      <Tabs
        items={[
          {
            key: "buses",
            label: "Buses",
            children: <BusesInformacion />,
          },
          {
            key: "conductores",
            label: "Conductores",
            children: <ConductoresInformacion />,
          },
        ]}
      />
    </div>
  );
}

