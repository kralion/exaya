import { Link } from "@tanstack/react-router";
import { Typography } from "antd";
import styles from "./not-found.module.css";

export function NotFoundPage() {
  return (
    <div className={styles.container}>
      <Typography.Title level={3}>Página no encontrada</Typography.Title>
      <Link to="/login" className={styles.link}>
        Volver al inicio
      </Link>
    </div>
  );
}
