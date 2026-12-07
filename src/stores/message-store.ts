import { type message } from "antd";
import { create } from "zustand";

type MessageApi = ReturnType<typeof message.useMessage>[0];

export interface OpenMessageOptions {
  content: string;
  type: "success" | "error" | "info" | "warning" | "loading";
  key?: "updatable";
  duration?: number;
}

interface MessageStore {
  api: MessageApi | null;
  setApi: (api: MessageApi) => void;
  openMessage: (options: OpenMessageOptions) => void;
}

export const useMessageStore = create<MessageStore>((set, get) => ({
  api: null,
  setApi: (api) => set({ api }),
  openMessage: ({ content, duration, key, type }) => {
    const { api } = get();
    if (!api) return;
    void api.open({ content, duration, key, type });
  },
}));
