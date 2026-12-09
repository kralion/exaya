import type React from "react";
import { Card, Typography, theme } from "antd";
import { Link } from "@tanstack/react-router";
import { ExportOutlined } from "@ant-design/icons";
import styles from "./control-pane-card.module.css";
const { Title } = Typography;
type Card = {
  cardTitle: string;
  children?: React.ReactNode;
  cardDescription: string;
  href: string;
};
const { Meta } = Card;

export const ControlPaneCard = ({
  cardTitle,
  children,
  cardDescription,
  href,
}: Card) => {
  const { token } = theme.useToken();

  return (
    <Card
      className={styles.card}
      style={{ borderColor: token.colorBorderSecondary }}
      type="inner"
      bordered={false}
      title={
        <Link to={href} className={styles.link}>
          <Title level={4} className={styles.linkTitle}>
            {cardTitle}
          </Title>
          <ExportOutlined className={styles.icon} aria-label="Ver más" />
        </Link>
      }
    >
      <Meta description={cardDescription} />
      {children}
    </Card>
  );
};
