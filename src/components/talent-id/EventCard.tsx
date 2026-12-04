import Image from "next/image";
import Link from "next/link";
import { CalendarDays, Clock, MapPin } from "lucide-react";
import { g15Bg, talentIdBg } from "@/lib/section-images";
import { GENDERS, be, kindLabel, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { EventStatusPill, Pill, goldText, tf } from "./TidUi";

type Ev = { code: string; name: string; kind: string; gender: string; ageGroup: string; birthYearFrom: number | null; birthYearTo: number | null; eventDate: Date | null; session: string; venue: string | null; status: string; regCloseAt: Date | null };

// ภาพประจำอีเวนต์ตามเพศ (ภาพจริงของสมาคมฯ)
export const eventPhoto = (gender: string) => (gender === "F" ? g15Bg : talentIdBg);

// จำนวนวันที่เหลือก่อนปิดรับสมัคร (ปัดขึ้น)
function daysLeft(d: Date | null) {
  return d ? Math.ceil((d.getTime() - Date.now()) / 86_400_000) : null;
}

// การ์ดอีเวนต์แบบโปสเตอร์ (หน้าสาธารณะ / หน้าของนักกีฬา)
export function EventCard({ ev, footer }: { ev: Ev; footer?: React.ReactNode }) {
  const left = ev.status === "OPEN" ? daysLeft(ev.regCloseAt) : null;
  return (
    <article className="group relative isolate flex h-full flex-col overflow-hidden rounded-3xl border border-white/[0.08] bg-[#101213] transition-[transform,border-color,box-shadow] duration-500 hover:-translate-y-1.5 hover:border-[#f2c62e]/45 hover:shadow-[0_34px_70px_-34px_rgb(242_198_46/0.5)]">
      <Link href={`/talent-id/events/${ev.code}`} className="relative block h-60 overflow-hidden" aria-label={ev.name}>
        <Image src={eventPhoto(ev.gender)} alt="" fill placeholder="blur" sizes="(min-width:1024px) 400px, (min-width:640px) 50vw, 100vw" className="object-cover saturate-[0.8] transition-transform duration-[1.2s] ease-out group-hover:scale-[1.06]" />
        <span aria-hidden className="absolute inset-0 bg-linear-to-t from-[#101213] via-[#101213]/55 to-black/30" />
        <span aria-hidden className="absolute inset-0 bg-[repeating-linear-gradient(120deg,transparent_0_14px,rgb(255_255_255/0.025)_14px_15px)]" />
        <span className="absolute left-4 top-4 flex flex-wrap gap-1.5">
          <Pill tone={ev.gender === "F" ? "red" : "blue"}>{GENDERS[ev.gender as "M" | "F"]}</Pill>
          <EventStatusPill status={ev.status} />
        </span>
        {ev.eventDate && (
          <span className="absolute right-4 top-4 min-w-14 rounded-xl border border-white/15 bg-black/55 px-2.5 py-1.5 text-center backdrop-blur-md">
            <span className={`${tf} block text-2xl font-bold leading-none`}>{thDate(ev.eventDate, { day: "numeric" })}</span>
            <span className="mt-0.5 block text-[10px] font-semibold text-[#f2c62e]">{thDate(ev.eventDate, { month: "short" })}</span>
          </span>
        )}
        <span className="absolute inset-x-5 bottom-3">
          <span className="block text-[11px] font-semibold tracking-wide text-[#f2c62e]">{kindLabel(ev.kind)}</span>
          <span className={`${tf} ${goldText} block text-7xl font-bold leading-[0.9] tracking-tight drop-shadow-[0_6px_24px_rgb(0_0_0/0.6)]`}>{ev.ageGroup}</span>
        </span>
      </Link>
      <div className="flex flex-1 flex-col px-5 pb-5 pt-3">
        <Link href={`/talent-id/events/${ev.code}`} className={`${tf} text-lg font-bold leading-snug transition-colors hover:text-[#f2c62e]`}>
          {ev.name}
        </Link>
        <ul className="mt-3 space-y-1.5 text-[13px] text-[#a9b1b4]">
          <li className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 flex-none text-[#f2c62e]" />
            {thDate(ev.eventDate, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
          </li>
          <li className="flex items-center gap-2">
            <Clock className="h-4 w-4 flex-none text-[#f2c62e]" />
            {sessionLabel(ev.session)}
            {ev.birthYearFrom ? ` · เกิด พ.ศ. ${be(ev.birthYearFrom)}${ev.birthYearTo && ev.birthYearTo !== ev.birthYearFrom ? `–${be(ev.birthYearTo)}` : ""}` : ""}
          </li>
          {ev.venue && (
            <li className="flex items-center gap-2">
              <MapPin className="h-4 w-4 flex-none text-[#f2c62e]" />
              <span className="truncate">{ev.venue}</span>
            </li>
          )}
        </ul>
        {left != null && left >= 0 && (
          <p className="mt-4 flex items-center gap-2 rounded-xl bg-[#f2c62e]/10 px-3 py-2 text-xs font-semibold text-[#f2c62e]">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#f2c62e] opacity-70 motion-reduce:animate-none" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#f2c62e]" />
            </span>
            {left === 0 ? "ปิดรับสมัครวันนี้" : `ปิดรับสมัครในอีก ${left} วัน`} · {thDate(ev.regCloseAt)}
          </p>
        )}
        {footer && <div className="mt-auto pt-5">{footer}</div>}
      </div>
    </article>
  );
}
