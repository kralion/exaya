import { Typography } from "antd";
import React from "react";
import SessionInfo from "./session-info";
import styles from "./appheader.module.css";
const { Title } = Typography;

export default function AppHeader({
  onOpenPerfil,
}: {
  onOpenPerfil?: () => void;
}) {
  return (
    <div>
      <div className={styles.brand}>
        <img
          src="https://cdn-icons-png.flaticon.com/128/10351/10351661.png"
          width={40}
          height={40}
          alt="logo"
          className={styles.logo}
        />

        <Title level={3} className={styles.title}>
          Exaya
        </Title>
      </div>

      <SessionInfo onOpenPerfil={onOpenPerfil} />
    </div>
  );
}
