import Link from "next/link";
import { CalendarDays, MapPin } from "lucide-react";
import { GENDERS, be, kindLabel, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { EventStatusPill, Pill, tf } from "./TidUi";

type Ev = { code: string; name: string; kind: string; gender: string; ageGroup: string; birthYearFrom: number | null; birthYearTo: number | null; eventDate: Date | null; session: string; venue: string | null; status: string; regCloseAt: Date | null };

// การ์ดอีเวนต์ (หน้าสาธารณะ / หน้าของนักกีฬา)
export function EventCard({ ev, footer }: { ev: Ev; footer?: React.ReactNode }) {
  return (
    <article className="flex h-full flex-col rounded-2xl border border-[#343a3e] bg-linear-to-br from-[#202427] to-[#171a1c] p-5 transition-colors hover:border-[#6b5a1e]">
      <div className="flex flex-wrap items-center gap-1.5">
        <Pill>{kindLabel(ev.kind)}</Pill>
        <Pill tone={ev.gender === "F" ? "red" : "blue"}>{GENDERS[ev.gender as "M" | "F"]}</Pill>
        <EventStatusPill status={ev.status} />
      </div>
      <Link href={`/talent-id/events/${ev.code}`} className="mt-3 block">
        <span className={`${tf} block text-3xl font-bold text-[#f2c62e]`}>{ev.ageGroup}</span>
        <span className="mt-1 block font-semibold leading-snug hover:text-[#f2c62e]">{ev.name}</span>
      </Link>
      <p className="mt-3 space-y-1 text-xs text-[#9aa2a7]">
        <span className="flex items-center gap-1.5">
          <CalendarDays className="h-3.5 w-3.5 text-[#f2c62e]" /> {thDate(ev.eventDate, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · {sessionLabel(ev.session)}
        </span>
        {ev.venue && (
          <span className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-[#f2c62e]" /> {ev.venue}
          </span>
        )}
        {ev.birthYearFrom && (
          <span className="block">
            เกิด พ.ศ. {be(ev.birthYearFrom)}
            {ev.birthYearTo && ev.birthYearTo !== ev.birthYearFrom ? `–${be(ev.birthYearTo)}` : ""}
          </span>
        )}
        {ev.status === "OPEN" && ev.regCloseAt && <span className="block text-[#f2c62e]">ปิดรับสมัคร {thDate(ev.regCloseAt)}</span>}
      </p>
      {footer && <div className="mt-auto pt-4">{footer}</div>}
    </article>
  );
}
