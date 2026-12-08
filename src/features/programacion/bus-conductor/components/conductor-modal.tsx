import { Button, Divider, Modal, Space, Tag, Typography } from "antd";
import { useState } from "react";
import { confirmDelete } from "@/components/common/confirm-delete";
import {
  useConductor,
  useDeleteConductor,
} from "@/shared/api/bus-conductor/queries";
import styles from "./conductor-modal.module.css";

const { Title, Paragraph, Text } = Typography;

type TProps = {
  id: string;
  activator: string;
  setConductorIdToEdit: (id: string) => void;
  setIsModalOpen: (value: boolean) => void;
};

export default function ConductorModal({
  id,
  activator,
  setConductorIdToEdit,
  setIsModalOpen,
}: TProps) {
  const conductorDeleteMutation = useDeleteConductor();
  const [open, setOpen] = useState(false);
  const { data: conductorSingle } = useConductor(id, { enabled: open });
  const showDeleteConfirm = (id: string) => {
    confirmDelete({
      title: "Estas segur@ de eliminar a este conductor ?",
      content: "Todos los datos serán eliminados",
      onOk: () => handleDeleteConductor(id),
    });
    setOpen(false);
  };

  const handleDeleteConductor = (id: string) => {
    conductorDeleteMutation.mutate({
      id,
    });
    setOpen(false);
  };
  function capitalizeFirstLetter(string: string | undefined) {
    if (string === undefined) {
      return "";
    }
    return string
      .toLowerCase()
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  }
  return (
    <>
      <Button
        className={styles.linkButton}
        onClick={() => setOpen(true)}
        type="link"
      >
        {activator}
      </Button>
      <Modal
        title={<Title level={3}>Información del Conductor</Title>}
        centered
        open={open}
        onCancel={() => {
          setOpen(false);
        }}
        okText="Guardar"
        onOk={() => {
          setOpen(false);
        }}
        width={550}
        footer={
          <Space>
            <Button
              onClick={() => {
                setConductorIdToEdit(conductorSingle?.response?.id as string);
                setIsModalOpen(true);
              }}
            >
              Editar
            </Button>
            <Button
              danger
              onClick={() =>
                showDeleteConfirm(conductorSingle?.response?.id as string)
              }
            >
              Eliminar
            </Button>
          </Space>
        }
      >
        <Divider className={styles.dividerTop} />
        <div className={styles.details}>
          <div className={styles.fields}>
            <Paragraph style={{ margin: 0 }}>
              <Typography.Text strong>Licencia : </Typography.Text>
              <Tag> {conductorSingle?.response?.numeroLicencia}</Tag>
            </Paragraph>

            <Paragraph style={{ margin: 0 }}>
              <Typography.Text strong>Nombres : </Typography.Text>
              <Typography.Text>
                {capitalizeFirstLetter(conductorSingle?.response?.nombres)}
              </Typography.Text>
            </Paragraph>
            <Paragraph style={{ margin: 0 }}>
              <Typography.Text strong>Apellidos : </Typography.Text>
              <Typography.Text>
                {capitalizeFirstLetter(conductorSingle?.response?.apellidos)}
              </Typography.Text>
            </Paragraph>

            <Paragraph style={{ margin: 0 }}>
              <Typography.Text strong>Télefono : </Typography.Text>
              <Typography.Text>
                {conductorSingle?.response?.telefono}
              </Typography.Text>
            </Paragraph>
            <Paragraph style={{ margin: 0 }}>
              <Typography.Text strong>Estado : </Typography.Text>
              <Tag
                className={styles.statusTag}
                color={
                  conductorSingle?.response?.disponibilidad === true
                    ? "green-inverse"
                    : "red-inverse"
                }
              >
                {conductorSingle?.response?.disponibilidad === true
                  ? "Disponible"
                  : "No Disponible"}
              </Tag>
            </Paragraph>
          </div>
          <img
            src={conductorSingle?.response?.foto as string}
            width={200}
            height={200}
            className={styles.photo}
            alt="Bus Preview"
          />
        </div>
      </Modal>
    </>
  );
}
