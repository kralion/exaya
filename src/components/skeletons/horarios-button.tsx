import { Space, Skeleton } from "antd";
import React from "react";
import styles from "./skeletons.module.css";

export default function ScheduleSkeleton() {
  return (
    <Space className={styles.column}>
      <Skeleton.Button
        style={{
          borderRadius: 16,
          width: 100,
          height: 30,
        }}
        active
        size="small"
      />
    </Space>
  );
}
