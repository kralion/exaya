import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

import { useSupabaseBrowser } from "@/stores/supabase-store";

/**
 * Re-resolves the router session after Supabase signs a user in or out, or
 * rotates a token in the background.
 *
 * The invalidation is deferred out of the auth callback on purpose: Supabase
 * holds its client lock while notifying listeners, and `router.invalidate()`
 * runs `beforeLoad`, which calls Supabase again.
 */
export function AuthStateSync() {
  const supabase = useSupabaseBrowser();
  const router = useRouter();

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      // Fires on mount; the root route `beforeLoad` already resolved it.
      if (event === "INITIAL_SESSION") {
        return;
      }

      window.setTimeout(() => {
        void router.invalidate();
      }, 0);
    });

    return () => subscription.unsubscribe();
  }, [supabase, router]);

  return null;
}
