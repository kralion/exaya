import { useThemeStore } from "@/stores/theme-store";
import { Button } from "antd";
import { MoonOutlined, SunOutlined } from "@ant-design/icons";

/** Toggle button for switching between light and dark themes. */
export default function ThemeToggle() {
  const mode = useThemeStore((state) => state.mode);
  const setMode = useThemeStore((state) => state.setMode);
  const isDark = mode === "dark";

  return (
    <Button
      type="text"
      shape="circle"
      aria-label={isDark ? "Activar modo claro" : "Activar modo oscuro"}
      title={isDark ? "Modo claro" : "Modo oscuro"}
      icon={isDark ? <SunOutlined /> : <MoonOutlined />}
      onClick={() => setMode(isDark ? "light" : "dark")}
    />
  );
}
