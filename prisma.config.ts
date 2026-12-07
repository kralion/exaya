import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    // Bun runs TypeScript and the `@/*` tsconfig paths, so no extra runner is
    // needed (tsx is not a dependency).
    seed: "bun prisma/seed.ts",
  },
  datasource: {
    // Migrations go through the session pooler: PgBouncer in transaction mode
    // (DATABASE_URL, port 6543) fails on DDL. Falls back to DATABASE_URL when
    // only one URL is set.
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "",
  },
});
