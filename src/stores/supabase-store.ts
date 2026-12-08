import type { SupabaseClient } from "@supabase/supabase-js";
import { create } from "zustand";

import { getSupabase } from "@/lib/supabase/browser";
import type { Database } from "@/types/public.types";

/**
 * The client itself lives in `src/lib/supabase/browser.ts` so the data layer (los
 * `db.ts` de cada feature y los de `src/shared/api`) y este store comparten una sola
 * instancia. Se mantiene el nombre exportado porque el ciclo de auth lo importa.
 */
export const getSupabaseBrowser = (): SupabaseClient<Database> => getSupabase();

interface SupabaseStore {
  getClient: () => SupabaseClient<Database>;
}

export const useSupabaseStore = create<SupabaseStore>(() => ({
  getClient: getSupabaseBrowser,
}));

/** One browser Supabase client for the whole app. */
export const useSupabaseBrowser = () =>
  useSupabaseStore((state) => state.getClient)();
