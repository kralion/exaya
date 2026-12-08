import { BusesInformacion } from "./components/buses-info";
import { ConductoresInformacion } from "./components/conductores-info-steps";
import { Tabs } from "antd";

export function BusConductor() {
  return (
    <div className="space-y-4">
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
