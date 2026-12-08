import { ProgramacionTable } from "./components/programacion-viajes-table";
import { ViajesForm } from "./components/viajes-form";
import { useState } from "react";
import layout from "@/styles/stack.module.css";

export function Viajes() {
  const [idToEdit, setIdToEdit] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div className={layout.stack}>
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
