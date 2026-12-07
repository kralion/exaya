import { Drawer, Grid, Tabs } from "antd";

import { CambiarPasswordForm } from "./cambiar-password-form";
import { PerfilForm } from "./perfil-form";

export function PerfilDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const screens = Grid.useBreakpoint();

  return (
    <Drawer
      placement="right"
      open={open}
      onClose={onClose}
      title="Mi perfil"
      width={screens.md ? 460 : "100%"}
    >
      <Tabs
        items={[
          {
            key: "perfil",
            label: "Perfil",
            children: <PerfilForm />,
          },
          {
            key: "seguridad",
            label: "Seguridad",
            children: <CambiarPasswordForm />,
          },
        ]}
      />
    </Drawer>
  );
}
