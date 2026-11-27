import { redirect } from "next/navigation";

// Old report links (?admin=...) now go through the dashboard link, which sets a cookie and drops the key from the URL
export default async function OldReport({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ admin?: string }> }) {
  const { slug } = await params;
  const { admin } = await searchParams;
  redirect(admin ? `/dashboard/${slug}/open?key=${encodeURIComponent(admin)}` : `/dashboard/${slug}`);
}
