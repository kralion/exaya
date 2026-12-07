import { Card, Image } from "antd";

type CardProps = {
  cardTitle: string;
  cardDescription: string;
  cardImage: string;
  delay: string;
};

export default function FeatureCard({
  cardTitle,
  cardDescription,
  cardImage,
  delay,
}: CardProps) {
  return (
    <Card
      data-aos="zoom-in"
      data-aos-delay={delay}
      data-aos-duration="500"
      style={{ height: "100%" }}
    >
      <Card.Meta
        avatar={
          <Image src={cardImage} alt={cardTitle} width={64} preview={false} />
        }
        title={cardTitle}
        description={cardDescription}
      />
    </Card>
  );
}
