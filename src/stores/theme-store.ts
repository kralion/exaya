import { create } from "zustand";

/** Ant Design algorithm name persisted in localStorage. */
export type AppTheme = "defaultAlgorithm" | "dark";

const THEME_STORAGE_KEY = "theme";

const applyTheme = (theme: AppTheme) => {
  document.documentElement.classList.toggle("dark", theme === "dark");
  localStorage.setItem(THEME_STORAGE_KEY, theme);
};

interface ThemeStore {
  theme: AppTheme;
  setTheme: (theme: AppTheme) => void;
  initialize: () => void;
}

export const useThemeStore = create<ThemeStore>((set) => ({
  theme: "defaultAlgorithm",
  setTheme: (theme) => {
    applyTheme(theme);
    set({ theme });
  },
  initialize: () => {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    if (savedTheme === "dark" || savedTheme === "defaultAlgorithm") {
      applyTheme(savedTheme);
      set({ theme: savedTheme });
    }
  },
}));
