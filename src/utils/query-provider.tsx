import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";

import { AppError } from "@/lib/supabase/errors";

/**
 * El `QueryClient` de toda la app.
 *
 * Un error `UNAUTHORIZED` en cualquier query o mutación significa que la sesión caducó:
 * se invalida el router para que los guards vuelvan a resolverla y manden a `/login`, en
 * vez de dejar una pantalla rota con datos que ya no se pueden leer.
 */
export function QueryProvider({ children }: { children: ReactNode }) {
  const router = useRouter();

  const [queryClient] = useState(() => {
    const onAuthError = (error: unknown) => {
      if (error instanceof AppError && error.code === "UNAUTHORIZED") {
        void router.invalidate();
      }
    };

    return new QueryClient({
      queryCache: new QueryCache({ onError: onAuthError }),
      mutationCache: new MutationCache({ onError: onAuthError }),
      defaultOptions: {
        queries: {
          staleTime: 60 * 1000,
          // La sesión se refresca en AuthStateSync; refetchear todo al volver a la
          // pestaña hacía que se sintiera como recargar la página.
          refetchOnWindowFocus: false,
        },
      },
    });
  });

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
