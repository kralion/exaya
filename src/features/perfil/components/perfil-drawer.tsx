import { Button, Divider, Drawer, Grid, Space, Switch, Tabs } from "antd";
import { useSignOut } from "@/hooks/use-session";
import { useThemeStore } from "@/stores/theme-store";
import { LogOut } from "lucide-react";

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
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);
  const signOut = useSignOut();
  const isDark = theme === "dark";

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
              <Space direction="vertical" className="w-full p-4" size="middle">
                <PerfilForm />
                <Divider />
                <Space
                  direction="horizontal"
                  align="center"
                  className="w-full"
                  size='large'
                >
                  <span>{isDark ? "Tema Claro" : "Tema Oscuro"}</span>
                  <Switch
                    checked={isDark}
                    onChange={(checked) =>
                      setTheme(checked ? "dark" : "defaultAlgorithm")
                    }
                  />
                </Space>
                <Button
                  type='primary'
                  danger
                  className="w-full text-left"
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
