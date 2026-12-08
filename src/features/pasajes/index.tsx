import { PasajesTable } from "./components/pasajes-table";

export { Manifiesto } from "./components/manifiesto";
export { PasajesTable };
export { ComprarPasajeModal } from "./components/comprar-pasaje-modal";
import { DatePicker, Flex } from "antd";
import dayjs from "dayjs";
import { useState } from "react";

export function Pasajes() {
  const [dayQuery, setDayQuery] = useState(dayjs());

  return (
    <div className="space-y-4">
      <Flex justify="flex-end">
        <DatePicker
          value={dayQuery}
          onChange={(d) => d && setDayQuery(d)}
          format="DD/MM/YYYY"
        />
      </Flex>
      <PasajesTable dayQuery={dayQuery} />
    </div>
  );
}
