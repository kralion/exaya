import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";

import { Route as rootRoute } from "@/routes/__root";
import type { AppSession } from "@/shared/auth/session";
import { useSupabaseBrowser } from "@/stores/supabase-store";

/**
 * Session comes from the root route `beforeLoad` (resolved on the server for the
 * first render, reused by client navigations), so there is no session query and
 * no loading flash on login, logout or tab focus.
 */
export function useSession() {
  const { session } = rootRoute.useRouteContext();

  return {
    data: session as AppSession,
    status: (session ? "authenticated" : "unauthenticated") as
      | "authenticated"
      | "unauthenticated",
  };
}

export function useSignOut() {
  const supabase = useSupabaseBrowser();
  const router = useRouter();
  const queryClient = useQueryClient();

  return async () => {
    await supabase.auth.signOut();
    // Drop cached per-user data before the guards re-run, so the next user never
    // sees the previous session's rows.
    queryClient.clear();
    await router.invalidate();
    await router.navigate({ to: "/login" });
  };
}
