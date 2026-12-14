import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { EVENT_FLOW, GENDERS, kindLabel, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { eventPath, nextStep, timing, type EventCounts } from "@/lib/talent-id/event-hub";
import { EventStatusPill, tf } from "./TidUi";

type BoxEvent = {
  id: number;
  name: string;
  kind: string;
  gender: string;
  ageGroup: string;
  eventDate: Date | null;
  session: string;
  venue: string | null;
  status: string;
  regMode: string;
  regCloseAt: Date | null;
  capacity: number | null;
};

// อีเวนต์ 1 กล่อง: สถานะ · ชื่อ · วัน/สถานที่ · แถบความคืบหน้า 5 ขั้น · ตัวเลข 3 ช่อง · ขั้นต่อไป — กดทั้งกล่องเพื่อเข้าไปจัดการ
export function EventBox({ ev, c }: { ev: BoxEvent; c: EventCounts }) {
  const at = EVENT_FLOW.indexOf(ev.status as (typeof EVENT_FLOW)[number]);
  const step = nextStep(ev, c);
  const when = timing(ev, c);
  return (
    <Link
      href={eventPath(ev.id)}
      className="group flex min-h-[17rem] flex-col rounded-xl border border-tid-line bg-tid-card p-5 transition-colors hover:border-tid-gold-line focus-visible:border-tid-gold-ink"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <EventStatusPill status={ev.status} />
        <span className="text-xs text-tid-dim">
          {GENDERS[ev.gender as "M" | "F"]} {ev.ageGroup}
        </span>
      </div>
      <h3 className="mt-3 text-lg font-bold leading-snug transition-colors group-hover:text-tid-gold-ink">{ev.name}</h3>
      <p className="mt-1 text-sm text-tid-muted">
        {thDate(ev.eventDate, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · {sessionLabel(ev.session)}
        {ev.venue ? ` · ${ev.venue}` : ""}
      </p>
      <p className="mt-0.5 text-xs text-tid-dim">{kindLabel(ev.kind)}</p>
      {when.length > 0 && (
        <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
          {when.map((w) => (
            <span key={w.text} className={w.urgent ? "font-semibold text-tid-gold-ink" : "text-tid-muted"}>
              {w.text}
            </span>
          ))}
        </p>
      )}

      <div className="mt-4 flex gap-1" role="img" aria-label={`ขั้นที่ ${at + 1} จาก ${EVENT_FLOW.length}`}>
        {EVENT_FLOW.map((s, k) => (
          <span key={s} className={`h-1.5 flex-1 rounded-full ${k <= at ? "bg-tid-gold" : "bg-tid-line"}`} />
        ))}
      </div>

      <dl className="mt-4 grid grid-cols-3 divide-x divide-tid-line-soft border-y border-tid-line-soft py-3 text-center">
        {[
          ["รายชื่อ", c.total],
          ["มีสิทธิ์", c.invited],
          ["มาถึง", c.arrived],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs text-tid-muted">{k}</dt>
            <dd className={`${tf} mt-0.5 text-2xl font-bold leading-none`}>{v}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-auto flex items-center gap-1.5 pt-4 text-sm font-semibold text-tid-gold-ink">
        <span className="min-w-0 flex-1">{step.text}</span>
        <ArrowRight aria-hidden className="h-4 w-4 flex-none transition-transform group-hover:translate-x-0.5" />
      </p>
    </Link>
  );
}

// กล่องสร้างอีเวนต์ (อยู่กล่องแรกของกริด — สร้างเสร็จจะได้กล่องใหม่แบบเดียวกัน)
export function NewEventBox() {
  return (
    <Link
      href="/talent-id/manage/events/new"
      className="flex min-h-[17rem] flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-tid-line-strong p-5 text-center text-tid-muted transition-colors hover:border-tid-gold-line hover:bg-tid-gold-wash hover:text-tid-text"
    >
      <span className="grid h-12 w-12 place-items-center rounded-full bg-tid-gold text-tid-on-gold">
        <Plus aria-hidden className="h-6 w-6" />
      </span>
      <span className="mt-1 text-base font-semibold text-tid-text">สร้างอีเวนต์ใหม่</span>
      <span className="text-sm">Talent ID · เรียกเข้าแคมป์ · คัดเลือกพิเศษ</span>
    </Link>
  );
}
