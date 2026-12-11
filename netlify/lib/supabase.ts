import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Cliente con service role: salta RLS, así que nunca sale del servidor.
 *
 * `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` las inyecta Netlify; no llevan
 * prefijo `VITE_` porque este bundle no llega al navegador.
 */
export const serviceClient = (): SupabaseClient => {
  const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL ?? "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
};
