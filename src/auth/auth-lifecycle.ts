import { getSupabaseBrowser } from "@/stores/supabase-store";
import { useAuthStore } from "@/stores/auth";
import { toAppUser, type AuthRefreshResult } from "@/auth/auth.types";

/**
 * Keeps the Zustand session in sync with Supabase Auth.
 *
 * Rules (see .agents/skills/supabase-auth):
 * - Supabase is the source of truth; the store only mirrors it.
 * - The app profile is fetched once per authentication event, from the
 *   `initialize_session()` RPC, never from individual components.
 * - No awaited Supabase call inside `onAuthStateChange`: Supabase holds its lock
 *   while notifying listeners, so the refresh is deferred to the next tick.
 * - TOKEN_REFRESHED does not invalidate application data.
 * - Stale responses cannot overwrite a newer session (generation counter).
 */

let generation = 0;
let stopListening: (() => void) | null = null;
let scheduled: number | null = null;

async function loadProfile(
  supabase: ReturnType<typeof getSupabaseBrowser>
): Promise<unknown> {
  const { data, error } = await supabase.rpc("initialize_session");
  if (error) {
    throw new Error(error.message);
  }
  return data;
}

/**
 * Resolves the session and the application profile. Safe to call from anywhere
 * (login, sign-up, manual retry, lifecycle).
 */
export async function refreshAuth(): Promise<AuthRefreshResult> {
  const supabase = getSupabaseBrowser();
  const store = useAuthStore.getState();
  const run = ++generation;

  store.setLoading();

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (run !== generation) return { ok: false, reason: "stale" };

  if (sessionError) {
    useAuthStore.getState().setError(sessionError.message);
    return { ok: false, reason: "error" };
  }

  if (!session) {
    useAuthStore.getState().setUnauthenticated();
    return { ok: false, reason: "unauthenticated" };
  }

  useAuthStore.getState().setSession(session);

  let payload: unknown;
  try {
    payload = await loadProfile(supabase);
  } catch (error) {
    if (run !== generation) return { ok: false, reason: "stale" };
    useAuthStore
      .getState()
      .setError(error instanceof Error ? error.message : "Error de sesión");
    return { ok: false, reason: "error" };
  }

  if (run !== generation) return { ok: false, reason: "stale" };

  const user = toAppUser(payload);
  if (!user) {
    // Authenticated in Supabase but unknown/disabled in the application.
    useAuthStore.getState().setUnauthenticated();
    return { ok: false, reason: "denied" };
  }

  useAuthStore.getState().setProfile(user);
  return { ok: true };
}

function scheduleRefresh() {
  if (scheduled !== null) window.clearTimeout(scheduled);
  scheduled = window.setTimeout(() => {
    scheduled = null;
    void refreshAuth();
  }, 0);
}

/** Starts listening to Supabase auth events. Idempotent; returns the cleanup. */
export function startAuthLifecycle(): () => void {
  if (stopListening) return stopListening;

  const supabase = getSupabaseBrowser();

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT") {
      useAuthStore.getState().reset();
      return;
    }
    // Fires on mount; the initial `refreshAuth` below already covers it.
    if (event === "INITIAL_SESSION") return;
    // A rotated token does not change the user or their application data.
    if (event === "TOKEN_REFRESHED") return;
    // Supabase re-emits SIGNED_IN every time a hidden tab becomes visible
    // (`_recoverAndRefresh` in GoTrueClient). Same user → same profile, so
    // reloading it would blank the shell and refetch every query.
    if (event === "SIGNED_IN") {
      const current = useAuthStore.getState();
      if (current.user && current.session?.user.id === session?.user.id) return;
    }

    // SIGNED_IN, USER_UPDATED, PASSWORD_RECOVERY
    scheduleRefresh();
  });

  void refreshAuth();

  stopListening = () => {
    subscription.unsubscribe();
    if (scheduled !== null) {
      window.clearTimeout(scheduled);
      scheduled = null;
    }
    stopListening = null;
  };

  return stopListening;
}
