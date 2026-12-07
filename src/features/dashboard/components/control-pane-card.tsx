import type React from "react";
import { Card, Typography } from "antd";
import { Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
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
  return (
    <Card
      className="h-fit cursor-pointer border-1 backdrop-blur-3xl  duration-200 hover:shadow-xl dark:border-zinc-800   dark:hover:bg-black/50 lg:h-auto"
      type="inner"
      bordered={false}
      title={
        <Link
          to={href}
          className="group flex items-center justify-between duration-100"
        >
          <Title level={4} className="pt-2 group-hover:opacity-70 ">
            {cardTitle}
          </Title>
          <ExternalLink
            className="text-black group-hover:opacity-70 dark:text-white"
            aria-label="Ver más"
          />
        </Link>
      }
    >
      <Meta description={cardDescription} />
      {children}
    </Card>
  );
};
