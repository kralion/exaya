import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { TRPCClientError, httpBatchLink, loggerLink } from "@trpc/client";
import { useRouter } from "@tanstack/react-router";
import superjson from "superjson";
import { useState, type ReactNode } from "react";

import { AuthStateSync } from "@/utils/auth-state-sync";
import { api } from "./api";

const getBaseUrl = () => {
  if (typeof window !== "undefined") return "";
  // Server-side: VITE_APP_URL may be unset in the hosting environment; Netlify
  // exposes the site URL as URL, so fall back to it instead of a relative URL.
  return (
    import.meta.env.VITE_APP_URL ??
    (typeof process !== "undefined" ? process.env.URL : undefined)
  );
};

export function TrpcProvider({ children }: { children: ReactNode }) {
  const router = useRouter();

  const [queryClient] = useState(
    () => {
      // An expired or revoked session surfaces as UNAUTHORIZED on any call. Let
      // the router re-resolve the session so the route guards bounce to /login
      // instead of leaving a broken screen behind.
      const onAuthError = (error: unknown) => {
        const code =
          error instanceof TRPCClientError
            ? (error.data as { code?: string } | null | undefined)?.code
            : undefined;

        if (code === "UNAUTHORIZED") {
          void router.invalidate();
        }
      };

      return new QueryClient({
        queryCache: new QueryCache({ onError: onAuthError }),
        mutationCache: new MutationCache({ onError: onAuthError }),
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            // Session freshness comes from AuthStateSync; refetching every
            // query on tab focus made returning to the tab feel like a reload.
            refetchOnWindowFocus: false,
          },
        },
      });
    }
  );
  const [trpcClient] = useState(() =>
    api.createClient({
      transformer: superjson,
      links: [
        loggerLink({
          enabled: (opts) =>
            import.meta.env.DEV ||
            (opts.direction === "down" && opts.result instanceof Error),
        }),
        httpBatchLink({
          url: `${getBaseUrl()}/api/trpc`,
          fetch(url, options) {
            return fetch(url, { ...options, credentials: "include" });
          },
        }),
      ],
    })
  );

  return (
    <api.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>
        <AuthStateSync />
        {children}
      </QueryClientProvider>
    </api.Provider>
  );
}
