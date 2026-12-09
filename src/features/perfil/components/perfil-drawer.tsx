import { Button, Divider, Drawer, Grid, Space, Tabs } from "antd";
import { useSignOut } from "@/hooks/use-session";
import { LogoutOutlined } from "@ant-design/icons";

import { CambiarPasswordForm } from "./cambiar-password-form";
import { PerfilForm } from "./perfil-form";
import styles from "./perfil-drawer.module.css";

export function PerfilDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const screens = Grid.useBreakpoint();
  const signOut = useSignOut();

  const handleSignOut = () => {
    void signOut();
  };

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
            children: (
              <Space direction="vertical" className={styles.panel} size="middle">
                <PerfilForm />
                <Divider />
                <Button
                  type="primary"
                  danger
                  className={styles.signOut}
                  onClick={handleSignOut}
                >
                  <LogoutOutlined />
                  Salir
                </Button>
              </Space>
            ),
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
