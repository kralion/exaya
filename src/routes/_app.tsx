import { Navigate, createFileRoute, Outlet } from "@tanstack/react-router";
import { Flex, Spin } from "antd";

import AppLayout from "@/components/common/layout";
import { useAuth } from "@/hooks/use-auth";

/**
 * Protected shell. The guard is client-side: the session lives in the Zustand
 * store (restored from Supabase cookies on mount), so an unknown status shows a
 * spinner instead of redirecting and flashing the login page.
 */
export const Route = createFileRoute("/_app")({
  component: AppShellLayout,
});

function AppShellLayout() {
  const { isAuthenticated, isLoading, user } = useAuth();

  // A background refresh (e.g. Supabase recovering the session on tab focus)
  // must not tear the shell down: keep rendering while a user is already known.
  if (isLoading && !user) {
    return (
      <Flex align="center" justify="center" style={{ minHeight: "100vh" }}>
        <Spin size="large" />
      </Flex>
    );
  }

  if (!isAuthenticated && !user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <AppLayout>
      <Outlet />
    </AppLayout>
  );
}
