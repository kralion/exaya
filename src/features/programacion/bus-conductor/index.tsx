import { BusesInformacion } from "./components/buses-info";
import { ConductoresInformacion } from "./components/conductores-info-steps";
import { Tabs } from "antd";
import UsuariosTable from "./components/usuarios-table";
import { UsuarioForm } from "./components/usuario-form";
import { useState } from "react";

export function BusConductor() {
  const [usuarioIdToEdit, setUsuarioIdToEdit] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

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
          {
            key: "usuarios",
            label: "Usuarios",
            children: (
              <div className="space-y-4">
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
