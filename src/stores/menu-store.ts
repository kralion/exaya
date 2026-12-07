import { create } from "zustand";

interface MenuStore {
  selectedKey: string;
  isCollapsed: boolean;
  setSelectedKey: (key: string) => void;
  toggleCollapsed: () => void;
}

export const useMenuStore = create<MenuStore>((set) => ({
  selectedKey: "",
  isCollapsed: false,
  setSelectedKey: (selectedKey) => set({ selectedKey }),
  toggleCollapsed: () => set((state) => ({ isCollapsed: !state.isCollapsed })),
}));
