import Link from "next/link";
import { CalendarDays, MapPin } from "lucide-react";
import { GENDERS, be, kindLabel, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { EventStatusPill, Pill, T, tf } from "./TidUi";

type Ev = { code: string; name: string; kind: string; gender: string; ageGroup: string; birthYearFrom: number | null; birthYearTo: number | null; eventDate: Date | null; session: string; venue: string | null; status: string; regCloseAt: Date | null };

// แถวอีเวนต์ (หน้าสาธารณะ / หน้าของนักกีฬา): รุ่นอายุ · ชื่อ · วัน/รอบ/สนาม · ปุ่มด้านขวา
export function EventCard({ ev, footer }: { ev: Ev; footer?: React.ReactNode }) {
  return (
    <article className={`${T.card} flex flex-wrap items-center gap-4 p-4 sm:p-5`}>
      <span className={`${tf} grid h-14 w-16 flex-none place-items-center rounded-xl bg-[#23272b] text-xl font-bold text-[#f2c62e]`}>{ev.ageGroup}</span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <Pill tone={ev.gender === "F" ? "red" : "blue"}>{GENDERS[ev.gender as "M" | "F"]}</Pill>
          <Pill tone="slate">{kindLabel(ev.kind)}</Pill>
          <EventStatusPill status={ev.status} />
        </div>
        <Link href={`/talent-id/events/${ev.code}`} className="mt-1.5 block font-bold leading-snug hover:text-[#8a6200]">
          {ev.name}
        </Link>
        <p className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-[#5b6470]">
          <span className="flex items-center gap-1.5">
            <CalendarDays className="h-4 w-4 text-[#c99700]" /> {thDate(ev.eventDate, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · {sessionLabel(ev.session)}
          </span>
          {ev.venue && (
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-[#c99700]" /> {ev.venue}
            </span>
          )}
          {ev.birthYearFrom && (
            <span>
              เกิด พ.ศ. {be(ev.birthYearFrom)}
              {ev.birthYearTo && ev.birthYearTo !== ev.birthYearFrom ? `–${be(ev.birthYearTo)}` : ""}
            </span>
          )}
        </p>
        {ev.status === "OPEN" && ev.regCloseAt && <p className="mt-1 text-xs font-semibold text-[#8a6200]">ปิดรับสมัคร {thDate(ev.regCloseAt)}</p>}
      </div>
      {footer && <div className="w-full sm:w-auto">{footer}</div>}
    </article>
  );
}
