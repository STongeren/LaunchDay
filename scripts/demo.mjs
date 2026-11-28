import { spawnSync } from "node:child_process";
import { generateKeyPairSync, randomBytes } from "node:crypto";
import { closeSync, openSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { parseEnv } from "node:util";

const require = createRequire(import.meta.url);
const port = process.env.PROOF_DEMO_PORT ?? "3198";
if (!/^\d{1,5}$/.test(port) || Number(port) < 1024 || Number(port) > 65535) {
  throw new Error("Set PROOF_DEMO_PORT to a port between 1024 and 65535.");
}

const secretsFile = ".env.feedback.local";
try {
  const newSecret = () => randomBytes(32).toString("hex");
  const { privateKey } = generateKeyPairSync("ed25519");
  const signingPem = privateKey.export({ type: "pkcs8", format: "pem" });
  writeFileSync(secretsFile, [
    `HMAC_SECRET=${newSecret()}`,
    `MOLLIE_SIMULATOR_SECRET=${newSecret()}`,
    `SIGNING_KEY=${Buffer.from(signingPem).toString("base64")}`,
    "",
  ].join("\n"), { flag: "wx", mode: 0o600 });
} catch (error) {
  if (error.code !== "EEXIST") throw error;
}
const { HMAC_SECRET, MOLLIE_SIMULATOR_SECRET, SIGNING_KEY } = parseEnv(readFileSync(secretsFile, "utf8"));
if (!HMAC_SECRET || !MOLLIE_SIMULATOR_SECRET || !SIGNING_KEY) {
  throw new Error("The local feedback configuration is incomplete.");
}

const publicUrl = `http://127.0.0.1:${port}`;
const nodeOptions = [process.env.NODE_OPTIONS];
// Early Node 22 releases need this flag for the Tailwind build dependencies.
if (!process.features.require_module && process.allowedNodeEnvironmentFlags.has("--experimental-require-module")) {
  nodeOptions.push("--experimental-require-module");
}
const env = {
  ...process.env,
  DATABASE_URL: "file:./dev.db-feedback",
  DIRECT_URL: "",
  HMAC_SECRET,
  MOLLIE_API_KEY: "",
  MOLLIE_SIMULATOR: "1",
  MOLLIE_SIMULATOR_SECRET,
  NEXT_TELEMETRY_DISABLED: "1",
  NODE_OPTIONS: nodeOptions.filter(Boolean).join(" "),
  OPENAI_API_KEY: "",
  PROOF_ORGANIZER_ACCOUNTS: "1",
  PUBLIC_URL: publicUrl,
  SIGNING_KEY,
  VERCEL: "",
};

function run(...args) {
  const result = spawnSync(process.execPath, args, { env, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

// Opening in append mode creates the file on Windows and preserves an existing database.
closeSync(openSync("prisma/dev.db-feedback", "a", 0o600));
run("scripts/prisma.mjs", "db", "push");
run("scripts/seed-proof.mjs", "--quiet");
const next = require.resolve("next/dist/bin/next");
run(next, "build");
console.log(`Proof feedback demo: ${publicUrl}`);
run(next, "start", "--hostname", "127.0.0.1", "--port", port);
