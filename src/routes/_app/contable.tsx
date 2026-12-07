import { Contable } from "@/features/contable";
import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/contable")({
  beforeLoad: ({ context }) => {
    if (context.session?.user.rol !== "ADMIN") {
      throw redirect({ to: "/dashboard" });
    }
  },
  component: ContablePage,
});

function ContablePage() {
  return <Contable />;
}
