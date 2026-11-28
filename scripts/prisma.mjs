import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { loadEnvFile } from "node:process";

if (existsSync(".env")) loadEnvFile(".env");

const sourceSchema = "prisma/schema.prisma";
const isPostgres = /^postgres(?:ql)?:\/\//.test(process.env.DATABASE_URL ?? "");
let schemaPath = sourceSchema;

if (isPostgres) {
  const source = readFileSync(sourceSchema, "utf8");
  const directUrl = process.env.DIRECT_URL ? '\n  directUrl = env("DIRECT_URL")' : "";
  const schema = source.replace('provider = "sqlite"', 'provider = "postgresql"')
    .replace('url      = env("DATABASE_URL")', 'url      = env("DATABASE_URL")' + directUrl);

  // Keep the committed SQLite schema and its relative database paths intact.
  schemaPath = "prisma/.generated-postgresql.prisma";
  writeFileSync(schemaPath, schema);
}

const require = createRequire(import.meta.url);
const prisma = require.resolve("prisma/build/index.js");
const result = spawnSync(process.execPath, [prisma, ...process.argv.slice(2), "--schema", schemaPath], { stdio: "inherit" });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
