import { create } from "zustand";
import { theme, type ThemeConfig } from "antd";

export type ThemeMode = "light" | "dark";

const THEME_STORAGE_KEY = "theme";
const BRAND_PRIMARY = "#FAAD14";

/** Builds the antd theme for a mode: seed token, algorithm and component tokens. */
const buildThemeConfig = (mode: ThemeMode): ThemeConfig => {
  const algorithm = mode === "dark" ? theme.darkAlgorithm : theme.defaultAlgorithm;

  // App chrome (header + sider) follows the algorithm: one step above black in
  // dark mode, the layout gray in light mode. Values come from the design
  // tokens, not hand-picked colors. Menu paints its own `itemBg` on top of the
  // sider, so it has to match or the nav items float on a lighter panel.
  const { colorBgElevated, colorBgLayout } = theme.getDesignToken({
    algorithm,
    token: { colorPrimary: BRAND_PRIMARY },
  });
  const bg = mode === "dark" ? colorBgElevated : colorBgLayout;

  return {
    algorithm,
    token: { colorPrimary: BRAND_PRIMARY },
    components: {
      Layout: { headerBg: bg, siderBg: bg },
      Menu: { itemBg: bg, subMenuItemBg: bg },
      Slider: {
        handleColor: "#d9d9d9",
        handleActiveColor: "#8c8c8c",
        handleSizeHover: 10,
      },
    },
  };
};

interface ThemeStore {
  mode: ThemeMode;
  themeConfig: ThemeConfig;
  setMode: (mode: ThemeMode) => void;
  initialize: () => void;
}

export const useThemeStore = create<ThemeStore>((set) => ({
  mode: "light",
  themeConfig: buildThemeConfig("light"),
  setMode: (mode) => {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
    set({ mode, themeConfig: buildThemeConfig(mode) });
  },
  initialize: () => {
    const savedMode = localStorage.getItem(THEME_STORAGE_KEY);
    if (savedMode === "light" || savedMode === "dark") {
      set({ mode: savedMode, themeConfig: buildThemeConfig(savedMode) });
    }
  },
}));
