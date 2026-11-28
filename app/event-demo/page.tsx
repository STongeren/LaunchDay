import EventDemo from "@/components/EventDemo";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default function EventDemoPage() {
  if (process.env.VERCEL && process.env.PROOF_EVENT_DEMO !== "1") notFound();
  return <EventDemo now={Date.now()} />;
}
