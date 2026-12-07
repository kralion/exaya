import { useThemeStore } from "@/stores/theme-store";
import { useEffect } from "react";

/** Applies the theme saved in localStorage after the first client render. */
export function ThemeSync() {
  useEffect(() => {
    useThemeStore.getState().initialize();
  }, []);

  return null;
}
