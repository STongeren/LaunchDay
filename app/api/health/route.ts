import { mollieKey, mollieMode } from "@/lib/mollie";
import { aiEnabled, aiModel } from "@/lib/ai";

export const dynamic = "force-dynamic";

// Shows which payment mode is active and whether AI is on, never the keys themselves
export function GET() {
  const k = mollieKey();
  const keyKind = !k ? "none" : k.startsWith("test_") ? "test" : k.startsWith("live_") ? "live" : k.startsWith("access_") ? "access-token" : /^["']/.test(k) ? "quoted" : "other";
  return Response.json({ mode: mollieMode(), keyKind, keyLength: k ? k.length : 0, ai: aiEnabled() ? "on" : "off", aiModel: aiEnabled() ? aiModel() : null }, { headers: { "Cache-Control": "no-store" } });
}
