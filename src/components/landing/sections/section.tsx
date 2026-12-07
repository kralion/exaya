import type { ReactNode } from "react";

type SectionProps = {
  children: ReactNode;
  id?: string;
};

/** Shared vertical rhythm and max width for every landing section. */
export default function Section({ children, id }: SectionProps) {
  return (
    <section
      id={id}
      className="mx-auto w-full max-w-6xl px-4 py-14 text-left lg:py-20"
    >
      {children}
    </section>
  );
}
