import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { GENDERS, be, kindLabel, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { hubCounts, hubEvent, timing } from "@/lib/talent-id/event-hub";
import { EventTabs } from "@/components/talent-id/EventTabs";
import { StatusBar } from "@/components/talent-id/StatusBar";
import { T } from "@/components/talent-id/TidUi";

// ข้างในกล่องอีเวนต์: หัวอีเวนต์ · แถบสถานะ (กดเปลี่ยนได้) · แท็บเครื่องมือ — ทุกเครื่องมือของอีเวนต์นี้อยู่ที่เดียว ไม่ต้องเลือกอีเวนต์ซ้ำ
export default async function EventHubLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const ev = await hubEvent((await params).id);
  const c = await hubCounts(ev.id);
  const born = ev.birthYearFrom ? ` · เกิด พ.ศ. ${be(ev.birthYearFrom)}${ev.birthYearTo && ev.birthYearTo !== ev.birthYearFrom ? `–${be(ev.birthYearTo)}` : ""}` : "";

  return (
    <>
      <Link href="/talent-id/manage/events" className="mb-3 inline-flex min-h-10 items-center gap-1.5 text-sm text-tid-muted hover:text-tid-text">
        <ArrowLeft className="h-4 w-4" /> อีเวนต์ทั้งหมด
      </Link>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-2xl font-bold leading-tight">{ev.name}</h2>
          <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-tid-muted">
            {GENDERS[ev.gender as "M" | "F"]} {ev.ageGroup}
            {born} · {thDate(ev.eventDate, { weekday: "short", day: "numeric", month: "long", year: "numeric" })} · {sessionLabel(ev.session)}
            {ev.venue ? ` · ${ev.venue}` : ""}
          </p>
          <p className="mt-0.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-tid-dim">
            <span>
              {ev.code} · {kindLabel(ev.kind)}
            </span>
            {timing(ev, c).map((w) => (
              <span key={w.text} className={w.urgent ? "font-semibold text-tid-gold-ink" : ""}>
                {w.text}
              </span>
            ))}
          </p>
        </div>
        <Link href={`/talent-id/events/${ev.code}`} target="_blank" className={T.btn2}>
          <ExternalLink className="h-4 w-4" /> หน้าสาธารณะ
        </Link>
      </div>
      <StatusBar ev={ev} />
      <EventTabs id={ev.id} badges={{ applicants: c.applied, invites: c.selected }} />
      <div className="mt-6">{children}</div>
    </>
  );
}
