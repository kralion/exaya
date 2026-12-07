import { Flex, Typography } from "antd";
import type { ReactNode } from "react";
import { containerStyle } from "./container";

const { Title, Paragraph } = Typography;

type PageContentProps = {
  title: string;
  description?: string;
  titleId?: string;
  children: ReactNode;
};

/** Envoltorio de las páginas públicas: contenedor y encabezado centrado. */
export default function PageContent({
  title,
  description,
  titleId,
  children,
}: PageContentProps) {
  return (
    <section style={{ paddingBlock: 48 }}>
      <div style={containerStyle}>
        <Flex
          vertical
          align="center"
          gap={8}
          style={{ textAlign: "center", marginBottom: 32 }}
        >
          <Title id={titleId} level={2} style={{ margin: 0 }}>
            {title}
          </Title>
          {description ? (
            <Paragraph type="secondary" style={{ margin: 0, maxWidth: 640 }}>
              {description}
            </Paragraph>
          ) : null}
        </Flex>

        {children}
      </div>
    </section>
  );
}
