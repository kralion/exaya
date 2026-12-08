import { Space, Skeleton } from "antd";
import React from "react";
import styles from "./skeletons.module.css";

export default function UserSkeleton() {
  return (
    <Space className={styles.userInfo}>
      <Skeleton.Avatar active size={60} />
      <Skeleton.Input active size="small" />
      <Skeleton.Button
        style={{
          borderRadius: 16,
          width: 70,
        }}
        active
        size="small"
      />
    </Space>
  );
}
