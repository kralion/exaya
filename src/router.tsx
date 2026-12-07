import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  const router = createTanStackRouter({
    routeTree,
    // Warm the next screen on hover/focus so navigation is instant; guards and
    // loaders already resolved the session in the root route context.
    defaultPreload: "intent",
    defaultPreloadDelay: 50,
    scrollRestoration: true,
  });
  return router;
}
