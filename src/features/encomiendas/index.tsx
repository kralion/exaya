import { EncomiendasForm } from "./components/form";
import { EncomiendasTable } from "./components/table";
import { useState } from "react";
import layout from "@/styles/stack.module.css";

export function Encomiendas() {
  const [encomiendaIdToEdit, setEncomiendaIdToEdit] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div className={layout.stack}>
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
