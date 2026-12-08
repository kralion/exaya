import { Button, Divider, Drawer, Grid, Space, Switch, Tabs } from "antd";
import { useSignOut } from "@/hooks/use-session";
import { useThemeStore } from "@/stores/theme-store";
import { LogOut } from "lucide-react";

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
  const mode = useThemeStore((state) => state.mode);
  const setMode = useThemeStore((state) => state.setMode);
  const signOut = useSignOut();
  const isDark = mode === "dark";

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
                <Space
                  direction="horizontal"
                  align="center"
                  className={styles.fullWidth}
                  size="large"
                >
                  <span>{isDark ? "Tema Claro" : "Tema Oscuro"}</span>
                  <Switch
                    checked={isDark}
                    onChange={(checked) => setMode(checked ? "dark" : "light")}
                  />
                </Space>
                <Button
                  type="primary"
                  danger
                  className={styles.signOut}
                  onClick={handleSignOut}
                >
                  <LogOut size={16} />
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
