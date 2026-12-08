import type { Session } from "@supabase/supabase-js";
import { create } from "zustand";

import type { AppSessionUser } from "@/shared/auth/session";

/**
 * Explicit authentication status, so guards can tell "still initializing" from
 * "no access" instead of flashing the login screen on every reload.
 */
export type AuthStatus =
  | "idle"
  | "loading"
  | "authenticated"
  | "unauthenticated"
  | "error";

interface AuthState {
  /** Supabase session (JWT + refresh token). */
  session: Session | null;
  /** Application profile, resolved from the `initialize_session()` RPC. */
  user: AppSessionUser | null;
  status: AuthStatus;
  error: string | null;

  setLoading: () => void;
  setSession: (session: Session) => void;
  setProfile: (user: AppSessionUser) => void;
  setUnauthenticated: () => void;
  setError: (message: string) => void;
  reset: () => void;
}

/**
 * Single source of truth for the application session on the client. Supabase
 * Auth owns the credentials; this store only mirrors them plus the profile.
 */
export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  user: null,
  status: "idle",
  error: null,

  setLoading: () => set({ status: "loading", error: null }),
  setSession: (session) => set({ session }),
  setProfile: (user) => set({ user, status: "authenticated", error: null }),
  setUnauthenticated: () =>
    set({ session: null, user: null, status: "unauthenticated", error: null }),
  setError: (message) =>
    set({ session: null, user: null, status: "error", error: message }),
  reset: () =>
    set({ session: null, user: null, status: "unauthenticated", error: null }),
}));
