import { FloatButton } from "antd";
import { Moon, Sun } from "lucide-react";
import { useThemeStore } from "@/stores/theme-store";

export function ThemeToggleFab() {
  const mode = useThemeStore((state) => state.mode);
  const setMode = useThemeStore((state) => state.setMode);
  const isDark = mode === "dark";

  return (
    <FloatButton
      type="primary"
      icon={isDark ? <Sun size={20} /> : <Moon size={20} />}
      tooltip={isDark ? "Modo claro" : "Modo oscuro"}
      onClick={() => setMode(isDark ? "light" : "dark")}
    />
  );
}
