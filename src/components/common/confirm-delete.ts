import { useModalStore } from "@/stores/modal-store";

type ConfirmDeleteOptions = {
  title: string;
  content?: string;
  onOk: () => void;
};

export function confirmDelete({ title, content, onOk }: ConfirmDeleteOptions) {
  useModalStore.getState().confirm({
    title,
    content,
    okText: "Sí",
    okType: "danger",
    cancelText: "No",
    centered: true,
    onOk,
  });
}
