// Creates /c/proof: Proof's own pre-order page (founders reserve a signed certificate for EUR 1).
// Prints the dashboard link once. Run: node scripts/seed-proof.mjs  (uses DATABASE_URL and HMAC_SECRET)
import { createHmac, randomBytes } from "crypto";
import { readFileSync, existsSync } from "fs";
import { PrismaClient } from "@prisma/client";

if (existsSync(".env")) for (const line of readFileSync(".env", "utf8").split("\n")) {
  const m = line.match(/^([A-Z_]+)="?([^"]*)"?$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}
const hmac = (v) => createHmac("sha256", process.env.HMAC_SECRET).update(v).digest("base64url");
const normName = (n) => n.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z ]/g, " ").split(/\s+/).filter((w) => w.length > 1).sort().join(" ");

const db = new PrismaClient();
const existing = await db.campaign.findUnique({ where: { slug: "proof" } });
if (existing) {
  console.log("proof campaign already exists");
  await db.$disconnect();
  process.exit(0);
}
const seller = process.env.PROOF_SELLER ?? "Proof team";
const c = await db.campaign.create({
  data: {
    slug: "proof", title: "Proof: signed demand certificate",
    blurb: "Reserve your signed Unique Payer Certificate for your next pitch or raise. €1 deposit, counts toward €19.",
    sellerName: seller, priceCents: 1900, depositCents: 100, deliveryEstimate: "December 2026",
    founderNameKey: hmac(normName(seller)), adminToken: randomBytes(18).toString("base64url"), onBoard: true,
  },
});
if (process.argv.includes("--quiet")) console.log("Created /c/proof");
else console.log(`created /c/proof. Dashboard link: ${process.env.PUBLIC_URL ?? "http://localhost:3334"}/dashboard/proof/open?key=${c.adminToken}`);
await db.$disconnect();
