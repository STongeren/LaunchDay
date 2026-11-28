// Picks the Prisma provider from DATABASE_URL: file:... -> sqlite (local), postgres... -> postgresql (Vercel + Neon).
// Keeps one schema file for both.
import { readFileSync, writeFileSync, existsSync } from "fs";

if (existsSync(".env") && !process.env.DATABASE_URL) {
  const m = readFileSync(".env", "utf8").match(/^DATABASE_URL="?([^"\n]+)"?/m);
  if (m) process.env.DATABASE_URL = m[1];
}
const url = process.env.DATABASE_URL ?? "";
const provider = /^postgres(ql)?:\/\//.test(url) ? "postgresql" : "sqlite";
const file = "prisma/schema.prisma";
const src = readFileSync(file, "utf8");
const out = src.replace(/(datasource db \{\s*provider\s*=\s*)"[^"]+"/, `$1"${provider}"`);
if (out !== src) writeFileSync(file, out);
console.log(`prisma provider: ${provider}`);
