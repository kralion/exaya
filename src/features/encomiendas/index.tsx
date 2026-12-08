import { EncomiendasForm } from "./components/form";
import { EncomiendasTable } from "./components/table";
import { useState } from "react";

export function Encomiendas() {
  const [encomiendaIdToEdit, setEncomiendaIdToEdit] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div className="space-y-4">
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
