import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GENDERS, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { eventPath, nextStep, timing, type EventCounts } from "@/lib/talent-id/event-hub";
import { EventStatusPill, tf } from "./TidUi";

type BoxEvent = {
  id: number;
  name: string;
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

// อีเวนต์ 1 กล่อง: สถานะ · ชื่อ · วัน/สถานที่ · ตัวเลข 3 ช่อง · ขั้นต่อไป — กดทั้งกล่องเพื่อเข้าไปจัดการ
export function EventBox({ ev, c }: { ev: BoxEvent; c: EventCounts }) {
  const step = nextStep(ev, c);
  const when = timing(ev, c);
  return (
    <Link
      href={eventPath(ev.id)}
      className="group flex min-h-[15rem] flex-col rounded-xl border border-tid-line bg-tid-card p-5 transition-colors hover:border-tid-gold-line focus-visible:border-tid-gold-ink"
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
      {when.length > 0 && (
        <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
          {when.map((w) => (
            <span key={w.text} className={w.urgent ? "font-semibold text-tid-gold-ink" : "text-tid-muted"}>
              {w.text}
            </span>
          ))}
        </p>
      )}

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
