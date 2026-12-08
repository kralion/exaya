import { Navigate, createFileRoute } from "@tanstack/react-router";

import { useAuth } from "@/hooks/use-auth";
import { esAdministrador } from "@/lib/auth/roles";
import { Contable } from "@/features/contable";

export const Route = createFileRoute("/_app/contable")({
  component: ContablePage,
});

function ContablePage() {
  // `_app` already guarantees an authenticated user; this narrows the role.
  const { user } = useAuth();

  if (!esAdministrador(user?.rol)) {
    return <Navigate to="/" replace />;
  }

  return <Contable />;
}
