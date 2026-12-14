import Link from "next/link";
import { CalendarDays, MapPin } from "lucide-react";
import { GENDERS, be, kindLabel, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { EventStatusPill } from "./TidUi";

type Ev = {
  code: string;
  name: string;
  kind: string;
  gender: string;
  ageGroup: string;
  birthYearFrom: number | null;
  birthYearTo: number | null;
  eventDate: Date | null;
  session: string;
  venue: string | null;
  status: string;
  regCloseAt: Date | null;
};

// การ์ดอีเวนต์ (ต้นแบบ .eventcard) สำหรับหน้าสาธารณะ / หน้าของนักกีฬา — วางเป็นกริดได้ · href = ลิงก์ชื่ออีเวนต์ (หน้าของนักกีฬาใช้ลิงก์ในหน้าของตัวเอง)
export function EventCard({ ev, footer, showStatus = false, href }: { ev: Ev; footer?: React.ReactNode; showStatus?: boolean; href?: string }) {
  return (
    <article className="flex flex-col rounded-xl border border-tid-line bg-tid-card p-5">
      <div className="flex flex-wrap items-center gap-2 text-sm text-tid-muted">
        <b className="text-tid-text">
          {GENDERS[ev.gender as "M" | "F"]} {ev.ageGroup}
        </b>
        · {kindLabel(ev.kind)}
        {showStatus && <EventStatusPill status={ev.status} />}
      </div>
      <h3 className="mb-2 mt-1 text-base font-bold leading-snug">
        <Link href={href ?? `/talent-id/events/${ev.code}`} className="hover:text-tid-gold-ink">
          {ev.name}
        </Link>
      </h3>
      <div className="space-y-1 text-sm text-tid-muted">
        <p className="flex items-center gap-1.5">
          <CalendarDays className="h-4 w-4 flex-none" /> {thDate(ev.eventDate, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · {sessionLabel(ev.session)}
        </p>
        {ev.venue && (
          <p className="flex items-center gap-1.5">
            <MapPin className="h-4 w-4 flex-none" /> {ev.venue}
          </p>
        )}
        {ev.birthYearFrom && (
          <p>
            เกิด พ.ศ. {be(ev.birthYearFrom)}
            {ev.birthYearTo && ev.birthYearTo !== ev.birthYearFrom ? `–${be(ev.birthYearTo)}` : ""}
          </p>
        )}
        {ev.status === "OPEN" && ev.regCloseAt && <p className="font-semibold text-tid-gold-ink">ปิดรับสมัคร {thDate(ev.regCloseAt)}</p>}
      </div>
      {footer && <div className="mt-auto pt-4">{footer}</div>}
    </article>
  );
}
