import { useAuth } from "@/hooks/use-auth";
import type { AppSession } from "@/shared/auth/session";

/**
 * Compatibility view over `useAuth` for the components that already read
 * `useSession().data?.user`. New code should use `useAuth` directly.
 */
export function useSession() {
  const { user, isLoading, isAuthenticated } = useAuth();

  return {
    data: (isAuthenticated && user ? { user } : null) as AppSession,
    status: (isLoading
      ? "loading"
      : isAuthenticated
      ? "authenticated"
      : "unauthenticated") as "loading" | "authenticated" | "unauthenticated",
  };
}

export function useSignOut() {
  return useAuth().signOut;
}
