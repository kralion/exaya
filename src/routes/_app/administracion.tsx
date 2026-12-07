import { Administracion } from "@/features/administracion";
import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/administracion")({
  beforeLoad: ({ context }) => {
    if (context.session?.user.rol !== "ADMIN") {
      throw redirect({ to: "/dashboard" });
    }
  },
  component: AdministracionPage,
});

function AdministracionPage() {
  return <Administracion />;
}
