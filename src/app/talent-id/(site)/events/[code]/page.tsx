import { redirect } from "next/navigation";
import { getPlayerUser } from "@/lib/talent-id/data";
import { EventDetail } from "@/components/talent-id/EventDetail";

export const dynamic = "force-dynamic";

// หน้าอีเวนต์ (สาธารณะ) · นักกีฬาที่ล็อกอินอยู่ → พาไปดูในหน้าของนักกีฬา จะได้ไม่ต้องสลับไปมา
export default async function EventPage({ params }: { params: Promise<{ code: string }> }) {
  const code = decodeURIComponent((await params).code).toUpperCase();
  if ((await getPlayerUser())?.player) redirect(`/talent-id/me/events/${encodeURIComponent(code)}`);
  return <EventDetail code={code} />;
}
