import { EventDetail } from "@/components/talent-id/EventDetail";

export const metadata = { title: "อีเวนต์ — Talent ID" };

// รายละเอียดอีเวนต์ในหน้าของนักกีฬา (เมนูเดิมอยู่ครบ ไม่ต้องกลับไปหน้าสาธารณะ)
export default async function MyEventPage({ params }: { params: Promise<{ code: string }> }) {
  return <EventDetail code={decodeURIComponent((await params).code).toUpperCase()} portal />;
}
