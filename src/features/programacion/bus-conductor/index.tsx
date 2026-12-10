import { BusesInformacion } from "./components/buses-info";
import { ConductoresInformacion } from "./components/conductores-info-steps";
import { RutasInformacion } from "@/features/rutas";
import { Tabs } from "antd";
import UsuariosTable from "./components/usuarios-table";
import { UsuarioForm } from "./components/usuario-form";
import { useState } from "react";
import layout from "@/styles/stack.module.css";

export function BusConductor() {
  const [usuarioIdToEdit, setUsuarioIdToEdit] = useState<number | undefined>(undefined);
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div className={layout.stack}>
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
          {
            key: "rutas",
            label: "Rutas",
            children: <RutasInformacion />,
          },
          {
            key: "usuarios",
            label: "Usuarios",
            children: (
              <div className={layout.stack}>
                <UsuariosTable
                  usuarioIdToEdit={usuarioIdToEdit}
                  isModalOpen={isModalOpen}
                  setUsuarioIdToEdit={setUsuarioIdToEdit}
                  setIsModalOpen={setIsModalOpen}
                />
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
