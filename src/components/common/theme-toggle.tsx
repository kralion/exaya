import { useThemeStore, type AppTheme } from "@/stores/theme-store";
import { Segmented } from "antd";
import { Moon, Sun } from "lucide-react";

/** Theme picker shown in the sidebar footer. */
export default function ThemeToggle() {
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);

  return (
    <Segmented
      block
      size="small"
      value={theme}
      onChange={(value) => setTheme(value as AppTheme)}
      options={[
        {
          value: "defaultAlgorithm",
          label: <Sun size={16} aria-label="Modo claro" />,
        },
        {
          value: "dark",
          label: <Moon size={16} aria-label="Modo oscuro" />,
        },
      ]}
    />
  );
}
