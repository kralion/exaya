import { tanstackRouter } from "@tanstack/router-plugin/vite";
import { defineConfig, loadEnv, type Plugin } from "vite";
import viteReact from "@vitejs/plugin-react";
import { resolve } from "node:path";

/**
 * En producción `/api/*` lo sirve la Netlify Function de `netlify/functions/api.ts`.
 * `vite dev` no ejecuta Netlify Functions, así que en desarrollo se monta el mismo
 * handler como middleware: un solo código, dos entornos.
 */
const API_HANDLER = resolve(process.cwd(), "netlify/functions/api.ts");

function netlifyFunctionsDev(): Plugin {
  return {
    name: "netlify-functions-dev",
    apply: "serve",
    configureServer(server) {
      const mode = server.config.mode;
      // Las variables del `.env` viven en `import.meta.env`; la función lee
      // `process.env`, así que en dev se copian al proceso.
      Object.assign(process.env, loadEnv(mode, process.cwd(), ""));

      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith("/api/")) return next();

        void (async () => {
          try {
            const { default: handler } = (await server.ssrLoadModule(
              API_HANDLER
            )) as { default: (request: Request) => Promise<Response> };

            const chunks: Buffer[] = [];
            for await (const chunk of req) chunks.push(chunk as Buffer);

            const request = new Request(
              new URL(
                req.url as string,
                `http://${req.headers.host ?? "localhost"}`
              ),
              {
                method: req.method,
                headers: req.headers as Record<string, string>,
                ...(req.method === "GET" || req.method === "HEAD"
                  ? {}
                  : { body: Buffer.concat(chunks) }),
              }
            );

            const response = await handler(request);

            res.statusCode = response.status;
            response.headers.forEach((value, key) => res.setHeader(key, value));
            res.end(Buffer.from(await response.arrayBuffer()));
          } catch (error) {
            next(error);
          }
        })();
      });
    },
  };
}

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  plugins: [
    // Must come before react() so route generation and code splitting run first.
    tanstackRouter({ target: "react" }),
    viteReact(),
    netlifyFunctionsDev(),
  ],
  css: {
    postcss: "./postcss.config.cjs",
  },
});
