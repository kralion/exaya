import { useNotificationStore } from "@/stores/notification-store";
import { notification } from "antd";
import { useEffect } from "react";

/** Renders the antd notification holder and publishes its API to the store. */
export function NotificationHolder() {
  const [api, contextHolder] = notification.useNotification();

  useEffect(() => {
    useNotificationStore.getState().setApi(api);
  }, [api]);

  return <>{contextHolder}</>;
}
