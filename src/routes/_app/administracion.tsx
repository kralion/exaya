import { Navigate, createFileRoute } from "@tanstack/react-router";

import { useAuth } from "@/hooks/use-auth";
import { Administracion } from "@/features/administracion";

export const Route = createFileRoute("/_app/administracion")({
  component: AdministracionPage,
});

function AdministracionPage() {
  // `_app` already guarantees an authenticated user; this narrows the role.
  const { user } = useAuth();

  if (user?.rol !== "ADMIN") {
    return <Navigate to="/" replace />;
  }

  return <Administracion />;
}
