import Link from "next/link";
import { CalendarDays, MapPin } from "lucide-react";
import { GENDERS, be, kindLabel, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { EventStatusPill, Pill } from "./TidUi";

type Ev = { code: string; name: string; kind: string; gender: string; ageGroup: string; birthYearFrom: number | null; birthYearTo: number | null; eventDate: Date | null; session: string; venue: string | null; status: string; regCloseAt: Date | null };

// การ์ดอีเวนต์ (ต้นแบบ .eventcard) สำหรับหน้าสาธารณะ / หน้าของนักกีฬา — วางเป็นกริดได้
export function EventCard({ ev, footer, showStatus = false }: { ev: Ev; footer?: React.ReactNode; showStatus?: boolean }) {
  return (
    <article className="flex flex-col rounded-[13px] border border-[#343a3e] p-4" style={{ background: "linear-gradient(140deg, #202427, #171a1c)" }}>
      <div className="flex flex-wrap items-center gap-1.5">
        <Pill tone="gold">{kindLabel(ev.kind)}</Pill>
        <Pill tone={ev.gender === "F" ? "red" : "blue"}>
          {GENDERS[ev.gender as "M" | "F"]} {ev.ageGroup}
        </Pill>
        {showStatus && <EventStatusPill status={ev.status} />}
      </div>
      <h3 className="my-[5px] font-bold leading-snug">
        <Link href={`/talent-id/events/${ev.code}`} className="hover:text-[#f2c62e]">
          {ev.name}
        </Link>
      </h3>
      <div className="space-y-0.5 text-[11px] text-[#9aa2a7]">
        <p className="flex items-center gap-1.5">
          <CalendarDays className="h-3.5 w-3.5 text-[#c99d12]" /> {thDate(ev.eventDate, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · {sessionLabel(ev.session)}
        </p>
        {ev.venue && (
          <p className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-[#c99d12]" /> {ev.venue}
          </p>
        )}
        {ev.birthYearFrom && (
          <p>
            เกิด พ.ศ. {be(ev.birthYearFrom)}
            {ev.birthYearTo && ev.birthYearTo !== ev.birthYearFrom ? `–${be(ev.birthYearTo)}` : ""}
          </p>
        )}
        {ev.status === "OPEN" && ev.regCloseAt && <p className="font-semibold text-[#f2c62e]">ปิดรับสมัคร {thDate(ev.regCloseAt)}</p>}
      </div>
      {footer && <div className="mt-auto pt-3">{footer}</div>}
    </article>
  );
}
