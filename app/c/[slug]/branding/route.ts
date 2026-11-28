import { db } from "@/lib/db";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const branding = await db.campaignBranding.findFirst({
    where: { campaign: { slug } },
    select: { image: true },
  });
  if (!branding) return new Response(null, { status: 404 });

  return new Response(new Uint8Array(branding.image), {
    headers: {
      "Content-Type": "image/webp",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
