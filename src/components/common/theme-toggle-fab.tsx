import { FloatButton } from "antd";
import { MoonOutlined, SunOutlined } from "@ant-design/icons";
import { useThemeStore } from "@/stores/theme-store";

export function ThemeToggleFab() {
  const mode = useThemeStore((state) => state.mode);
  const setMode = useThemeStore((state) => state.setMode);
  const isDark = mode === "dark";

  return (
    <FloatButton
      type="primary"
      icon={isDark ? <SunOutlined /> : <MoonOutlined />}
      tooltip={isDark ? "Modo claro" : "Modo oscuro"}
      onClick={() => setMode(isDark ? "light" : "dark")}
    />
  );
}
