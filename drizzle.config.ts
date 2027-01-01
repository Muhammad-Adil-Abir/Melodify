import "dotenv/config";
import { defineConfig } from "drizzle-kit";
<<<<<<< HEAD
export default defineConfig({ dialect: "postgresql", schema: "./src/db/schema.ts", dbCredentials: { url: process.env.DATABASE_URL! } });
=======

/**
 * Drizzle Kit configuration.
 * Uses DATABASE_URL from the environment so no credentials live in the repo.
 */
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:5432/app_db",
  },
  verbose: true,
  strict: false,
});
>>>>>>> f54242eb078b69febe18c8c16c2cf64c7405b954
