import { ResultForm } from "@/components/ui/ResultForm";
import { setEventStatus } from "@/app/talent-id/manage/actions";
import { EVENT_FLOW, EVENT_STATUS } from "@/lib/talent-id/constants";
import { tf } from "./TidUi";

// สถานะอีเวนต์: กดเลือกขั้นไหนก็ได้ทันที (ย้อน/ข้ามได้)
const HINT: Record<string, string> = {
  DRAFT: "นักกีฬายังไม่เห็นอีเวนต์",
  OPEN: "นักกีฬาเห็นและกดสมัครได้",
  CLOSED: "ปิดรับสมัคร ตรวจรายชื่อได้",
  ANNOUNCED: "นักกีฬาเห็นผล ทีม เบอร์ และกดยืนยันได้",
  DONE: "จบแล้ว ดูย้อนหลังได้",
};

export function StatusBar({ ev }: { ev: { id: number; status: string } }) {
  return (
    <section className="rounded-[14px] border border-[#343a3e] bg-[#171a1c] p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="px-2 text-[11px] text-[#9aa2a7]">สถานะอีเวนต์</span>
        {EVENT_FLOW.map((s, k) => (
          <ResultForm key={s} action={setEventStatus} quiet>
            <input type="hidden" name="id" value={ev.id} />
            <input type="hidden" name="status" value={s} />
            <button
              title={HINT[s]}
              aria-pressed={ev.status === s}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${ev.status === s ? "border-[#74601e] bg-[#3a321a] text-[#f2c62e]" : "border-[#343a3e] bg-[#1a1e20] text-[#b7bec1] hover:text-[#f5f5f1]"}`}
            >
              <span className={`${tf} opacity-70`}>{String(k + 1).padStart(2, "0")}</span>
              {EVENT_STATUS[s].label}
            </button>
          </ResultForm>
        ))}
        <span className="ml-auto px-2 text-[11px] text-[#9aa2a7]">{HINT[ev.status]}</span>
      </div>
    </section>
  );
}
