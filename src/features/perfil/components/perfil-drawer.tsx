import { Button, Divider, Drawer, Grid, Space, Tabs } from "antd";
import { useSignOut } from "@/hooks/use-session";
import { useThemeStore } from "@/stores/theme-store";
import { Moon, Sun } from "lucide-react";
import { LogoutIcon } from "@/components/ui/icons/log-out";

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
      <Space direction="vertical" className="w-full p-4" size="middle">
        <Button
          type="text"
          className="w-full"
          onClick={() => setTheme(isDark ? "defaultAlgorithm" : "dark")}
        >
          {isDark ? <Sun size={16} /> : <Moon size={16} />}
          {isDark ? "Tema Claro" : "Tema Oscuro"}
        </Button>
        <Divider />
        <Button
          type="text"
          danger
          className="w-full text-left"
          onClick={handleSignOut}
        >
          <LogoutIcon />
          Salir
        </Button>
      </Space>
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
