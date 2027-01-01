// `npm run setup` creates .env, the database, its tables and demo data.
import { existsSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { spawnSync } from "node:child_process";
import pg from "pg";

const readEnv = () => (existsSync(".env") ? readFileSync(".env", "utf8") : "");
const hasUrl = () => /^DATABASE_URL=(?!.*YOUR_PASSWORD).+/m.test(readEnv() + "\n" + (existsSync(".env.local") ? readFileSync(".env.local", "utf8") : ""));
const stop = (message) => { console.error(`\n${message}\n`); process.exit(1); };

// Windows Notepad often saves the file as .env.txt
if (!existsSync(".env") && existsSync(".env.txt")) renameSync(".env.txt", ".env");

if (process.argv.includes("--check")) {
  if (!process.env.DATABASE_URL && !hasUrl()) stop("DATABASE_URL is missing. Run: npm run setup");
  process.exit(0);
}

if (!hasUrl()) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const password = await rl.question("PostgreSQL password for user 'postgres': ");
  rl.close();
  const url = `postgresql://postgres:${encodeURIComponent(password)}@localhost:5432/melodify`;
  writeFileSync(".env", `DATABASE_URL=${url}\nNEXT_PUBLIC_APP_URL=http://localhost:3000\nGOOGLE_CLIENT_ID=\nGOOGLE_CLIENT_SECRET=\nRESEND_API_KEY=\nEMAIL_FROM=\n`);
  console.log("Created .env");
}

const { config } = await import("dotenv");
config({ path: [".env.local", ".env"], quiet: true });
const target = new URL(process.env.DATABASE_URL);
const name = decodeURIComponent(target.pathname.slice(1));
if (["localhost", "127.0.0.1"].includes(target.hostname)) {
  target.pathname = "/postgres";
  const client = new pg.Client({ connectionString: target.toString() });
  try {
    await client.connect();
    const found = await client.query("select 1 from pg_database where datname = $1", [name]);
    if (!found.rowCount) await client.query(`create database "${name.replaceAll('"', '""')}"`);
    await client.end();
  } catch (error) {
    stop(`Could not connect to PostgreSQL: ${error.message}\nCheck that PostgreSQL is installed and running, and that the password in .env is correct.`);
  }
}

for (const script of ["db:push", "db:seed"]) {
  if (spawnSync(`npm run ${script}`, { stdio: "inherit", shell: true }).status !== 0) stop(`${script} failed.`);
}
console.log("\nSetup complete. Now run: npm run dev");
