import { useThemeStore } from "@/stores/theme-store";
import { Button } from "antd";
import { Moon, Sun } from "lucide-react";

/** Toggle button for switching between light and dark themes. */
export default function ThemeToggle() {
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);
  const isDark = theme === "dark";

  return (
    <Button
      type="text"
      shape="circle"
      aria-label={isDark ? "Activar modo claro" : "Activar modo oscuro"}
      title={isDark ? "Modo claro" : "Modo oscuro"}
      icon={isDark ? <Sun size={18} /> : <Moon size={18} />}
      onClick={() => setTheme(isDark ? "defaultAlgorithm" : "dark")}
    />
  );
}
