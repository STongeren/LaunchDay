/**
 * OpenAI layer. Everything here degrades gracefully: without OPENAI_API_KEY (or on any error or timeout)
 * the callers get null and fall back to plain, deterministic text, so the product never depends on the key.
 * Only aggregate numbers and the founder's own product text are sent, never backer data.
 */

export const aiEnabled = () => !!(process.env.OPENAI_API_KEY ?? "").trim();
export const aiModel = () => (process.env.OPENAI_MODEL ?? "gpt-5-mini").trim();

type AskOpts = { maxTokens?: number; timeoutMs?: number; json?: boolean };

export async function ask(system: string, user: string, { maxTokens = 300, timeoutMs = 8000, json = false }: AskOpts = {}): Promise<string | null> {
  const key = (process.env.OPENAI_API_KEY ?? "").trim();
  if (!key) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      signal: ctrl.signal,
      body: JSON.stringify({
        model: aiModel(),
        instructions: system,
        input: user,
        max_output_tokens: maxTokens,
        ...(json ? { text: { format: { type: "json_object" } } } : {}),
      }),
    });
    if (!r.ok) { console.error("openai", r.status, (await r.text()).slice(0, 300)); return null; }
    const d = await r.json();
    const text: string = d.output_text ?? d.output?.flatMap((o: { content?: { type: string; text?: string }[] }) => o.content ?? []).filter((c: { type: string }) => c.type === "output_text").map((c: { text?: string }) => c.text ?? "").join("") ?? "";
    return text.trim() || null;
  } catch (e) {
    console.error("openai", (e as Error).message);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Turns a founder's rough sentence into a tight pre-order blurb and an honest delivery hint. */
export async function writeBlurb(title: string, rough: string): Promise<{ blurb: string; delivery: string } | null> {
  const out = await ask(
    "You write pre-order pages for early-stage products. Plain English, no hype words (revolutionary, seamless, game-changing), no emoji, no exclamation marks. " +
      "Return JSON: {\"blurb\": string, \"delivery\": string}. blurb: at most 2 sentences, at most 220 characters, says what it is and who it is for. " +
      "delivery: a realistic month and year at least 4 months from now, like \"March 2027\". Invent nothing about features the founder did not mention.",
    `Product name: ${title.slice(0, 80)}\nFounder's rough description: ${rough.slice(0, 400)}`,
    { maxTokens: 200, json: true },
  );
  if (!out) return null;
  try {
    const j = JSON.parse(out);
    if (typeof j.blurb !== "string" || !j.blurb.trim()) return null;
    return { blurb: j.blurb.trim().slice(0, 400), delivery: String(j.delivery ?? "").slice(0, 40) };
  } catch { return null; }
}

export type SummaryInput = {
  title: string; unique: number; raw: number; outsideShare: number; score: number; conversion: number; visits: number; refunds: number;
  sources: Record<string, number>; breakdown: { reason: string; points: number }[]; mode: string;
};

/** Two or three sentences an investor can read in ten seconds. Not part of the signed payload. */
export async function investorSummary(s: SummaryInput): Promise<{ text: string; ai: boolean }> {
  const facts =
    `Product: ${s.title}\nUnique paying people: ${s.unique}\nRaw payments: ${s.raw}\nShare from outside the founder's network: ${s.outsideShare}%\n` +
    `Credibility score: ${s.score}/100\nDeductions: ${s.breakdown.length ? s.breakdown.map((b) => `${b.reason} (${b.points})`).join("; ") : "none"}\n` +
    `Visitors who backed: ${s.conversion}% of ${s.visits} visits\nRefunds: ${s.refunds}\nSources: ${Object.entries(s.sources).map(([k, v]) => `${k}=${v}`).join(", ") || "none"}\nPayment mode: ${s.mode}`;
  const out = await ask(
    "You are a sceptical seed investor's analyst. Read the demand numbers for a pre-order campaign and write 2 or 3 short sentences in plain English for the investor. " +
      "Lead with the single most important fact. Name the biggest doubt if there is one. Never invent numbers, never use hype, no emoji, no bullet points, at most 60 words. " +
      "If payment mode is a test mode, do not mention it; that is shown elsewhere.",
    facts,
    { maxTokens: 160 },
  );
  if (out) return { text: out, ai: true };
  return { text: fallbackSummary(s), ai: false };
}

export function fallbackSummary(s: SummaryInput): string {
  if (s.unique === 0) return "No paying backers yet, so there is nothing to judge. The first ten independent deposits say more than any waitlist.";
  const dupes = s.raw - s.unique;
  const parts = [`${s.unique} different people paid a deposit${dupes > 0 ? `, after merging ${dupes} repeat payment${dupes === 1 ? "" : "s"}` : ""}.`];
  parts.push(s.outsideShare >= 70 ? `${s.outsideShare}% came from outside the founder's own network, which is the number that matters.` : `Only ${s.outsideShare}% came from outside the founder's network, so most of this is still friends and colleagues.`);
  if (s.breakdown.length) parts.push(`Biggest doubt: ${s.breakdown[0].reason}.`);
  else if (s.score >= 90) parts.push("Nothing in the data lowers the credibility score.");
  return parts.join(" ");
}
