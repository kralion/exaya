import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";

import { refreshAuth } from "@/auth/auth-lifecycle";
import { useAuthStore } from "@/stores/auth";
import { useSupabaseBrowser } from "@/stores/supabase-store";

/**
 * Auth as a React API. Components read the Zustand store through this hook and
 * never call Supabase auth directly.
 */
export function useAuth() {
  const session = useAuthStore((state) => state.session);
  const user = useAuthStore((state) => state.user);
  const status = useAuthStore((state) => state.status);
  const error = useAuthStore((state) => state.error);

  const supabase = useSupabaseBrowser();
  const router = useRouter();
  const queryClient = useQueryClient();

  const signOut = async () => {
    await supabase.auth.signOut();
    useAuthStore.getState().reset();
    // Drop cached per-user data before the guards react, so the next user never
    // sees the previous session's rows.
    queryClient.clear();
    await router.navigate({ to: "/login" });
  };

  return {
    session,
    user,
    status,
    error,
    isLoading: status === "idle" || status === "loading",
    isAuthenticated: status === "authenticated",
    signOut,
    refresh: refreshAuth,
  };
}
