import { theme, Typography } from "antd";

type SectionHeaderProps = {
  eyebrow: string;
  title: string;
  description?: string;
  align?: "left" | "center";
};

export default function SectionHeader({
  eyebrow,
  title,
  description,
  align = "left",
}: SectionHeaderProps) {
  const { token } = theme.useToken();

  return (
    <div
      className={
        align === "center"
          ? "mx-auto max-w-2xl text-center"
          : "max-w-2xl text-left"
      }
    >
      <Typography.Text
        strong
        className="text-xs uppercase tracking-widest"
        style={{ color: token.colorPrimary }}
      >
        {eyebrow}
      </Typography.Text>
      <Typography.Title
        level={2}
        className="!mb-3 !mt-2 !text-3xl lg:!text-4xl"
      >
        {title}
      </Typography.Title>
      {description ? (
        <Typography.Paragraph
          type="secondary"
          className="!mb-0 !text-base lg:!text-lg"
        >
          {description}
        </Typography.Paragraph>
      ) : null}
    </div>
  );
}
