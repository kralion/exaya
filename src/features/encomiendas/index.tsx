import { EncomiendasForm } from "./components/form";
import { EncomiendasTable } from "./components/table";
import { Typography } from "antd";
import { useState } from "react";

export function Encomiendas() {
  const [encomiendaIdToEdit, setEncomiendaIdToEdit] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div className="space-y-4">
      <Typography.Title level={3}>Encomiendas</Typography.Title>
      <EncomiendasTable
        setEncomiendaIdToEdit={setEncomiendaIdToEdit}
        setIsModalOpen={setIsModalOpen}
      />
      <EncomiendasForm
        encomiendaIdToEdit={encomiendaIdToEdit}
        setEncomiendaIdToEdit={setEncomiendaIdToEdit}
        isModalOpen={isModalOpen}
        setIsModalOpen={setIsModalOpen}
      />
    </div>
  );
}

