import { type notification } from "antd";
import type { NotificationPlacement } from "antd/es/notification/interface";
import { create } from "zustand";

type NotificationApi = ReturnType<typeof notification.useNotification>[0];

export interface OpenNotificationOptions {
  placement: NotificationPlacement;
  message: string;
  description?: string;
  type: "success" | "info" | "warning" | "error";
}

interface NotificationStore {
  api: NotificationApi | null;
  setApi: (api: NotificationApi) => void;
  openNotification: (options: OpenNotificationOptions) => void;
}

export const useNotificationStore = create<NotificationStore>((set, get) => ({
  api: null,
  setApi: (api) => set({ api }),
  openNotification: ({ placement, message, description, type }) => {
    const { api } = get();
    if (!api) return;
    api.open({ message, description, placement, type, role: "alert" });
  },
}));
