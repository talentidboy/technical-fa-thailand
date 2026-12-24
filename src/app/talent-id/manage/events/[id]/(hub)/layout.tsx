import Link from "next/link";
import { ArrowLeft, Settings } from "lucide-react";
import { GENDERS, be, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { eventPath, hubCounts, hubEvent, timing } from "@/lib/talent-id/event-hub";
import { EventTabs } from "@/components/talent-id/EventTabs";
import { StatusBar } from "@/components/talent-id/StatusBar";
import { T } from "@/components/talent-id/TidUi";

// ข้างในกล่องอีเวนต์: หัวอีเวนต์ + ปุ่มตั้งค่า · สถานะตอนนี้ · แท็บงานตามลำดับ
export default async function EventHubLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const ev = await hubEvent((await params).id);
  const c = await hubCounts(ev.id);
  const born = ev.birthYearFrom ? ` · เกิด พ.ศ. ${be(ev.birthYearFrom)}${ev.birthYearTo && ev.birthYearTo !== ev.birthYearFrom ? `–${be(ev.birthYearTo)}` : ""}` : "";

  return (
    <>
      <div className="mb-2 flex items-center justify-between gap-3">
        <Link href="/talent-id/manage/events" className="inline-flex min-h-11 items-center gap-1.5 text-sm text-tid-muted hover:text-tid-text">
          <ArrowLeft className="h-4 w-4" /> อีเวนต์ทั้งหมด
        </Link>
        <Link href={eventPath(ev.id, "settings")} className={T.btn2}>
          <Settings className="h-4 w-4" /> ตั้งค่า
        </Link>
      </div>
      <h2 className="text-2xl font-bold leading-tight">{ev.name}</h2>
      <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-tid-muted">
        {GENDERS[ev.gender as "M" | "F"]} {ev.ageGroup}
        {born} · {thDate(ev.eventDate, { weekday: "short", day: "numeric", month: "long", year: "numeric" })} · {sessionLabel(ev.session)}
        {ev.venue ? ` · ${ev.venue}` : ""}
        {timing(ev, c).map((w) => (
          <span key={w.text} className={w.urgent ? "font-semibold text-tid-gold-ink" : ""}>
            {" "}
            · {w.text}
          </span>
        ))}
      </p>
      <div className="mt-2">
        <StatusBar ev={ev} />
      </div>
      <EventTabs id={ev.id} badges={{ applicants: c.applied, teams: ev.status === "ANNOUNCED" ? c.unassigned : 0 }} />
      <div className="mt-6">{children}</div>
    </>
  );
}
