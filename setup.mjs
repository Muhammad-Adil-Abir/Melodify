// `npm run setup` creates .env, the database, its tables and demo data.
import { existsSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { spawnSync } from "node:child_process";
import dotenv from "dotenv";
import pg from "pg";

const stop = (message) => { console.error(`\n${message}\n`); process.exit(1); };
const read = (file) => (existsSync(file) ? readFileSync(file, "utf8") : "");
const checkOnly = process.argv.includes("--check");

// Windows Notepad often saves the file as .env.txt
if (!existsSync(".env") && existsSync(".env.txt")) renameSync(".env.txt", ".env");

// Same priority as Next.js: system variable, then .env.local, then .env
const local = dotenv.parse(read(".env.local")).DATABASE_URL;
const source = process.env.DATABASE_URL ? "a Windows environment variable" : local ? ".env.local" : ".env";
let url = process.env.DATABASE_URL || local || dotenv.parse(read(".env")).DATABASE_URL;

async function connect(value) {
  try {
    const target = new URL(value);
    const name = decodeURIComponent(target.pathname.slice(1));
    const isLocal = ["localhost", "127.0.0.1"].includes(target.hostname);
    if (!checkOnly && isLocal) target.pathname = "/postgres";
    const client = new pg.Client({ connectionString: target.toString() });
    await client.connect();
    if (!checkOnly && isLocal) {
      const found = await client.query("select 1 from pg_database where datname = $1", [name]);
      if (!found.rowCount) await client.query(`create database "${name.replaceAll('"', '""')}"`);
    }
    await client.end();
    return null;
  } catch (error) {
    return error;
  }
}

const wrongPassword = `PostgreSQL rejected the password from ${source}.`;

if (checkOnly) {
  if (!url) stop("DATABASE_URL is missing. Run: npm run setup");
  const error = await connect(url);
  if (error) stop(`${error.code === "28P01" ? wrongPassword : `Database error: ${error.message || error.code}`}\nRun: npm run setup`);
  process.exit(0);
}

url ||= "postgresql://postgres:YOUR_PASSWORD@localhost:5432/melodify";
let error = url.includes("YOUR_PASSWORD") ? { code: "28P01" } : await connect(url);

for (let attempt = 0; error?.code === "28P01" && attempt < 3; attempt++) {
  if (source !== ".env") stop(`${wrongPassword}\nDelete DATABASE_URL there, then run setup again.`);
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const password = await rl.question("PostgreSQL password for your database user: ");
  rl.close();
  const next = new URL(url);
  next.password = encodeURIComponent(password);
  url = next.toString();
  error = await connect(url);
  if (error?.code === "28P01") console.log("Wrong password.");
}
if (error) stop(`Could not connect to PostgreSQL: ${error.message || error.code}\nCheck that the PostgreSQL service is running and the password is correct.`);

if (source === ".env") {
  const env = read(".env") || read(".env.example");
  const line = `DATABASE_URL=${url}`;
  writeFileSync(".env", /^DATABASE_URL=.*$/m.test(env) ? env.replace(/^DATABASE_URL=.*$/m, () => line) : `${line}\n${env}`);
}

for (const script of ["db:push", "db:seed"]) {
  if (spawnSync(`npm run ${script}`, { stdio: "inherit", shell: true }).status !== 0) stop(`${script} failed.`);
}
console.log("\nSetup complete. Now run: npm run dev");
