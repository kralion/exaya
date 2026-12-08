import { type Modal } from "antd";
import { create } from "zustand";

type ModalApi = ReturnType<typeof Modal.useModal>[0];

interface ModalStore {
  api: ModalApi | null;
  setApi: (api: ModalApi) => void;
  confirm: (options: Parameters<ModalApi["confirm"]>[0]) => void;
}

export const useModalStore = create<ModalStore>((set, get) => ({
  api: null,
  setApi: (api) => set({ api }),
  confirm: (options) => {
    const { api } = get();
    if (!api) return;
    api.confirm(options);
  },
}));
