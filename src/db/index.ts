import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
<<<<<<< HEAD
  throw new Error("DATABASE_URL is missing. Stop the server, run `npm run setup` in the project folder, then `npm run dev`.");
=======
  throw new Error("DATABASE_URL is required");
>>>>>>> f54242eb078b69febe18c8c16c2cf64c7405b954
}

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

export const pool =
  globalForDb.__arenaNextJsPostgresqlPool ??
  new Pool({
    connectionString: databaseUrl,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

export const db = drizzle(pool);
