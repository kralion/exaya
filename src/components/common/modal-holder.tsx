import { useModalStore } from "@/stores/modal-store";
import { Modal } from "antd";
import { useEffect } from "react";

/** Renders the antd modal holder and publishes its API to the store. */
export function ModalHolder() {
  const [api, contextHolder] = Modal.useModal();

  useEffect(() => {
    useModalStore.getState().setApi(api);
  }, [api]);

  return <>{contextHolder}</>;
}
