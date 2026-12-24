import { ChevronDown } from "lucide-react";
import { ResultForm } from "@/components/ui/ResultForm";
import { setEventStatus } from "@/app/talent-id/manage/actions";
import { EVENT_FLOW, EVENT_STATUS, type EventStatus } from "@/lib/talent-id/constants";
import { EventStatusPill } from "./TidUi";

const HINT: Record<EventStatus, string> = {
  DRAFT: "นักกีฬายังไม่เห็นอีเวนต์",
  OPEN: "นักกีฬาเห็นและกดสมัครได้",
  CLOSED: "ปิดรับสมัคร ตรวจรายชื่อ",
  ANNOUNCED: "นักกีฬาเห็นผล ทีม และเบอร์",
  DONE: "จบแล้ว ดูย้อนหลังได้",
};

// สถานะตอนนี้ + ปุ่ม "เปลี่ยน" (เลือกขั้นไหนก็ได้ ย้อน/ข้ามได้) — ปกติเปลี่ยนจากปุ่ม "ขั้นต่อไป" ในหน้าภาพรวมก็พอ
export function StatusBar({ ev }: { ev: { id: number; status: string } }) {
  return (
    <details key={ev.status} className="group text-sm">
      <summary className="inline-flex min-h-11 cursor-pointer list-none flex-wrap items-center gap-x-2.5 [&::-webkit-details-marker]:hidden">
        <EventStatusPill status={ev.status} />
        <span className="text-tid-muted">{HINT[ev.status as EventStatus]}</span>
        <span className="inline-flex items-center gap-1 font-semibold underline decoration-tid-underline underline-offset-4">
          เปลี่ยนสถานะ <ChevronDown aria-hidden className="h-4 w-4 transition-transform group-open:rotate-180" />
        </span>
      </summary>
      <div className="mt-1 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {EVENT_FLOW.map((s) => (
          <ResultForm key={s} action={setEventStatus} quiet>
            <input type="hidden" name="id" value={ev.id} />
            <input type="hidden" name="status" value={s} />
            <button aria-pressed={ev.status === s} disabled={ev.status === s} className={`h-full w-full rounded-lg border px-3.5 py-2.5 text-left ${ev.status === s ? "border-tid-gold bg-tid-gold-wash" : "border-tid-line hover:bg-tid-hover"}`}>
              <b className="block">{EVENT_STATUS[s].label}</b>
              <span className="text-xs text-tid-muted">{HINT[s]}</span>
            </button>
          </ResultForm>
        ))}
      </div>
    </details>
  );
}
