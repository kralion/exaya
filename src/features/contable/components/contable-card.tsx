import { Card, Skeleton, Space, Typography, theme } from "antd";
import styles from "./contable-card.module.css";
type Card = {
  cardTitle: string;
  cardIcon: string;
  cardConcept: string;
  cardValue: number | undefined;
  isLoading: boolean;
};
export function ContableCard({
  cardTitle,
  cardIcon,
  cardConcept,
  cardValue,
  isLoading,
}: Card) {
  const { token } = theme.useToken();

  return (
    <Card title={cardTitle} hoverable className={styles.card}>
      {isLoading ? (
        <Skeleton.Button
          style={{
            width: 150,
            height: 25,
          }}
          active
        />
      ) : (
        <Typography.Title level={3}>
          {cardValue?.toLocaleString("es-PE", {
            style: "currency",
            currency: "PEN",
          })}
        </Typography.Title>
      )}
      <Card.Meta
        description={
          <Space className={styles.concept}>
            <img src={cardIcon} alt="icon" width={20} height={20} />
            {cardConcept}
          </Space>
        }
        className={styles.meta}
        style={{ color: token.colorTextDescription }}
      />
    </Card>
  );
}
