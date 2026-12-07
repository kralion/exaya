import { Modal } from "antd";

type ConfirmDeleteOptions = {
  title: string;
  content?: string;
  onOk: () => void;
};

export function confirmDelete({
  title,
  content,
  onOk,
}: ConfirmDeleteOptions) {
  Modal.confirm({
    title,
    content,
    okText: "Sí",
    okType: "danger",
    cancelText: "No",
    centered: true,
    onOk,
  });
}
