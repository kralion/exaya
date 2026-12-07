import { createServerFn } from "@tanstack/react-start";
import { getRequest, getResponseHeaders } from "@tanstack/react-start/server";

import { getAppSession } from "@/server/auth";
import type { AppSession } from "@/shared/auth/session";

/**
 * Resolves the Supabase-backed session on the server so route `beforeLoad`
 * guards (and every component, via the root route context) get it on the first
 * render instead of after a client query round trip.
 *
 * `getUser()` may rotate the refresh token, so the resulting cookies are copied
 * onto the server function response — otherwise a rotation would be lost and
 * the browser would keep a token Supabase already revoked.
 */
export const fetchSession = createServerFn({ method: "GET" }).handler(
  async (): Promise<AppSession> => {
    const refreshed = new Headers();
    const session = await getAppSession(getRequest(), refreshed);

    if (refreshed.has("set-cookie")) {
      const responseHeaders = getResponseHeaders() as unknown as Headers;
      const withSetCookie = refreshed as Headers & {
        getSetCookie?: () => Array<string>;
      };
      const cookies =
        typeof withSetCookie.getSetCookie === "function"
          ? withSetCookie.getSetCookie()
          : [refreshed.get("set-cookie")].filter(
              (cookie): cookie is string => Boolean(cookie)
            );

      for (const cookie of cookies) {
        responseHeaders.append("set-cookie", cookie);
      }
    }

    return session;
  }
);
