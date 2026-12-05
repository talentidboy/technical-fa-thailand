import { ResultForm } from "@/components/ui/ResultForm";
import { setEventStatus } from "@/app/talent-id/manage/actions";
import { EVENT_FLOW, EVENT_STATUS } from "@/lib/talent-id/constants";
import { tf } from "./TidUi";

// สถานะอีเวนต์: กดเลือกขั้นไหนก็ได้ทันที (ย้อน/ข้ามได้)
const HINT: Record<string, string> = { DRAFT: "นักกีฬายังไม่เห็นอีเวนต์", OPEN: "นักกีฬาเห็นและกดสมัครได้", CLOSED: "ปิดรับสมัคร ตรวจรายชื่อได้", ANNOUNCED: "นักกีฬาเห็นผล ทีม เบอร์ และกดยืนยันได้", DONE: "จบแล้ว ดูย้อนหลังได้" };

// แถบสถานะแบบปุ่มต่อกันเป็นแถวเดียว (ขั้นปัจจุบันพื้นทอง) + คำอธิบายสั้นของขั้นนั้น
export function StatusBar({ ev }: { ev: { id: number; status: string } }) {
  return (
    <section aria-label="สถานะอีเวนต์" className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <span className="text-sm text-[#9aa2a7]">สถานะ</span>
      <div className="flex flex-wrap overflow-hidden rounded-lg border border-[#2a2f33]">
        {EVENT_FLOW.map((s, k) => (
          <ResultForm key={s} action={setEventStatus} quiet className={k > 0 ? "border-l border-[#2a2f33]" : ""}>
            <input type="hidden" name="id" value={ev.id} />
            <input type="hidden" name="status" value={s} />
            <button
              title={HINT[s]}
              aria-pressed={ev.status === s}
              className={`flex min-h-10 items-center gap-1.5 px-3.5 text-sm transition-colors ${ev.status === s ? "bg-[#f2c62e] font-semibold text-[#171717]" : "text-[#aab2b6] hover:bg-[#181b1d] hover:text-[#f5f5f1]"}`}
            >
              <span className={`${tf} text-xs opacity-60`}>{k + 1}</span>
              {EVENT_STATUS[s].label}
            </button>
          </ResultForm>
        ))}
      </div>
      <span className="text-sm text-[#8b9499]">{HINT[ev.status]}</span>
    </section>
  );
}
