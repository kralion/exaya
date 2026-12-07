import { containerStyle } from "./container";
import type { ReactNode } from "react";

type PageSectionProps = {
  children: ReactNode;
  id?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
};

/** Sección con contenedor centrado, sin estilos propios. */
export default function PageSection({
  children,
  id,
  ariaLabel,
  ariaLabelledBy,
}: PageSectionProps) {
  return (
    <section
      id={id}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      style={{ paddingBlock: 48 }}
    >
      <div style={containerStyle}>{children}</div>
    </section>
  );
}
