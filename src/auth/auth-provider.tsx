import { useEffect } from "react";

import { startAuthLifecycle } from "@/auth/auth-lifecycle";

/** Mounts the Supabase → Zustand auth lifecycle for the whole app. */
export function AuthProvider() {
  useEffect(() => startAuthLifecycle(), []);
  return null;
}
