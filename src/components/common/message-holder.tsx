import { useMessageStore } from "@/stores/message-store";
import { message } from "antd";
import { useEffect } from "react";

/** Renders the antd message holder and publishes its API to the store. */
export function MessageHolder() {
  const [api, contextHolder] = message.useMessage();

  useEffect(() => {
    useMessageStore.getState().setApi(api);
  }, [api]);

  return <>{contextHolder}</>;
}
