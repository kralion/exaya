import { ProgramacionTable } from "./components/programacion-viajes-table";
import { ViajesForm } from "./components/viajes-form";
import { useState } from "react";

export function Viajes() {
  const [idToEdit, setIdToEdit] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div className="space-y-4">
      <ProgramacionTable
        setIdToEdit={setIdToEdit}
        setIsModalOpen={setIsModalOpen}
      />
      <ViajesForm
        idToEdit={idToEdit}
        setIdToEdit={setIdToEdit}
        isModalOpen={isModalOpen}
        setIsModalOpen={setIsModalOpen}
      />
    </div>
  );
}
