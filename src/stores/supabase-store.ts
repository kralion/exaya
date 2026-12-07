import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { create } from "zustand";

let browserClient: SupabaseClient | null = null;

/** Creates the browser client on first use, so importing the store is safe. */
export const getSupabaseBrowser = (): SupabaseClient => {
  browserClient ??= createBrowserClient(
    import.meta.env.VITE_SUPABASE_URL,
    import.meta.env.VITE_SUPABASE_ANON_KEY
  );
  return browserClient;
};

interface SupabaseStore {
  getClient: () => SupabaseClient;
}

export const useSupabaseStore = create<SupabaseStore>(() => ({
  getClient: getSupabaseBrowser,
}));

/** One browser Supabase client for the whole app. */
export const useSupabaseBrowser = () =>
  useSupabaseStore((state) => state.getClient)();
