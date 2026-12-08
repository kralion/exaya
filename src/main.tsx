import { createRoot } from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";

import { getRouter } from "./router";

const router = getRouter();

createRoot(document.getElementById("root") as HTMLElement).render(
  <RouterProvider router={router} />
);
