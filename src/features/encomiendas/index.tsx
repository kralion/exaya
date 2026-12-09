import { EncomiendasForm } from "./components/form";
import { EncomiendasTable } from "./components/table";
import { useState } from "react";
import layout from "@/styles/stack.module.css";

export function Encomiendas({
  viajeId,
  salida,
}: {
  viajeId?: number;
  salida?: string;
}) {
  const [encomiendaIdToEdit, setEncomiendaIdToEdit] = useState<number | undefined>(undefined);
  // El viaje llega desde la acción "Registrar encomienda" de Boletos.
  const [viajePreset, setViajePreset] = useState(
    viajeId ? { viajeId, salida } : undefined
  );
  const [isModalOpen, setIsModalOpen] = useState(Boolean(viajeId));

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
        setIsModalOpen={(value) => {
          setIsModalOpen(value);
          if (!value) setViajePreset(undefined);
        }}
        viajeId={viajePreset?.viajeId}
        salida={viajePreset?.salida}
      />
    </div>
  );
}
