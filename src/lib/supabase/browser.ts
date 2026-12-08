import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/public.types";

/**
 * One browser Supabase client for the whole app.
 *
 * Lazy on purpose: importing this module happens during SSR too, and creating the
 * client there would try to read `document.cookie`. Every data call goes through
 * `getSupabase()` inside the function body.
 *
 * The same instance is what `src/stores/supabase-store.ts` exposes, so there is
 * never a second GoTrue instance refreshing tokens in parallel.
 */
let client: SupabaseClient<Database> | null = null;

export const getSupabase = (): SupabaseClient<Database> => {
  client ??= createBrowserClient<Database>(
    import.meta.env.VITE_SUPABASE_URL,
    import.meta.env.VITE_SUPABASE_ANON_KEY
  );
  return client;
};
