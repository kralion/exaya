import { Skeleton, Space, theme } from "antd";
import React from "react";
import { TruckOutlined } from "@ant-design/icons";
import styles from "./skeletons.module.css";

export default function ParcelSkeleton() {
  const { token } = theme.useToken();

  return (
    <div
      className={styles.parcel}
      style={{ borderColor: token.colorBorderSecondary }}
    >
      <div className={styles.row}>
        <div className={styles.identity}>
          <div
            className={styles.iconBox}
            style={{ backgroundColor: token.colorFillTertiary }}
          >
            <TruckOutlined />
          </div>
          <Space direction="vertical">
            <Skeleton.Input active size="small" />

            <Skeleton.Input active size="small" />
          </Space>
        </div>
        <div className={styles.actions}>
          <Skeleton.Button
            style={{
              borderRadius: 16,
              width: 70,
            }}
            active
            size="small"
          />
        </div>
      </div>
      <div className={styles.details}>
        <div className={styles.row}>
          <div
            className={styles.label}
            style={{ color: token.colorTextSecondary }}
          >
            Ubicación Actual
          </div>

          <div className={styles.value}>
            <Skeleton.Input active size="small" />
          </div>
        </div>
        <div className={styles.row}>
          <div
            className={styles.label}
            style={{ color: token.colorTextSecondary }}
          >
            Estimación de Llegada
          </div>

          <div className={styles.value}>
            <Skeleton.Input active size="small" />
          </div>
        </div>
        <div className={styles.row}>
          <div
            className={styles.label}
            style={{ color: token.colorTextSecondary }}
          >
            Importe Total
          </div>

          <div className={styles.value}>
            <Skeleton.Input active size="small" />
          </div>
        </div>
      </div>
    </div>
  );
}
