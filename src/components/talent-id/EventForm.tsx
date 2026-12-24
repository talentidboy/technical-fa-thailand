import { ResultForm } from "@/components/ui/ResultForm";
import { saveEvent } from "@/app/talent-id/manage/actions";
import { EVENT_KINDS, REG_MODES, SESSIONS, be } from "@/lib/talent-id/constants";
import { Field, T } from "./TidUi";

type Ev = {
  id: number;
  name: string;
  kind: string;
  gender: string;
  ageGroup: string;
  birthYearFrom: number | null;
  birthYearTo: number | null;
  eventDate: Date | null;
  session: string;
  venue: string | null;
  regMode: string;
  regCloseAt: Date | null;
  capacity: number | null;
  description: string | null;
  teamCount: number;
};
const ymd = (d: Date | null) => (d ? new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 10) : "");

// ฟอร์มสร้าง/แก้ไขอีเวนต์ — ปีเกิดกรอกเป็น พ.ศ.
export function EventForm({ ev, gender }: { ev?: Ev; gender: "M" | "F" }) {
  return (
    <ResultForm action={saveEvent} className={`${T.card} space-y-5 p-5 sm:p-6`}>
      {ev && <input type="hidden" name="id" value={ev.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="ชื่ออีเวนต์ *" className="sm:col-span-2">
          <input name="name" required defaultValue={ev?.name} placeholder="เช่น Talent ID U15 ภาคกลาง รอบคัดเลือก" className={T.input} />
        </Field>
        <Field label="เพศ *">
          <select name="gender" defaultValue={ev?.gender ?? gender} className={T.input}>
            <option value="M">ชาย</option>
            <option value="F">หญิง</option>
          </select>
        </Field>
        <Field label="รุ่นอายุ *">
          <input name="ageGroup" required defaultValue={ev?.ageGroup} placeholder="U15" className={T.input} />
        </Field>
        <Field label="ปีเกิด (พ.ศ.) ตั้งแต่">
          <input name="birthYearFrom" type="number" defaultValue={be(ev?.birthYearFrom) ?? ""} placeholder="2554" className={T.input} />
        </Field>
        <Field label="ปีเกิด (พ.ศ.) ถึง">
          <input name="birthYearTo" type="number" defaultValue={be(ev?.birthYearTo) ?? ""} placeholder="2555" className={T.input} />
        </Field>
        <Field label="วันคัดเลือก / วันงาน">
          <input name="eventDate" type="date" defaultValue={ymd(ev?.eventDate ?? null)} className={T.input} />
        </Field>
        <Field label="รอบ">
          <select name="session" defaultValue={ev?.session ?? "MORNING"} className={T.input}>
            {Object.entries(SESSIONS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </Field>
        <Field label="สถานที่" className="sm:col-span-2">
          <input name="venue" defaultValue={ev?.venue ?? ""} placeholder="สนาม / จังหวัด" className={T.input} />
        </Field>
        <Field label="วิธีรับนักกีฬา">
          <select name="regMode" defaultValue={ev?.regMode ?? "APPLY"} className={T.input}>
            {Object.entries(REG_MODES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </Field>
        <Field label="ปิดรับสมัครวันที่">
          <input name="regCloseAt" type="date" defaultValue={ymd(ev?.regCloseAt ?? null)} className={T.input} />
        </Field>
      </div>
      <details open={!!ev} className="border-t border-tid-line-soft pt-3">
        <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold">เพิ่มเติม (ไม่กรอกก็ได้)</summary>
        <div className="mt-2 grid gap-4 sm:grid-cols-2">
          <Field label="ประเภท">
            <select name="kind" defaultValue={ev?.kind ?? "TALENT_ID"} className={T.input}>
              {Object.entries(EVENT_KINDS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Field>
          <Field label="รับจำนวน (คน)">
            <input name="capacity" type="number" min={1} defaultValue={ev?.capacity ?? ""} className={T.input} />
          </Field>
          <Field label="จำนวนทีมวันงาน (1–9)">
            <input name="teamCount" type="number" min={1} max={9} defaultValue={ev?.teamCount ?? 4} className={T.input} />
          </Field>
          <Field label="รายละเอียด / สิ่งที่ต้องเตรียม" className="sm:col-span-2">
            <textarea name="description" rows={4} defaultValue={ev?.description ?? ""} className={T.input} />
          </Field>
        </div>
      </details>
      {!ev && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="openNow" className="h-4 w-4 accent-tid-gold-ink" /> เปิดรับสมัครทันที (ไม่ติ๊ก = เก็บเป็นฉบับร่าง)
        </label>
      )}
      <button type="submit" className={T.btn}>
        {ev ? "บันทึกการแก้ไข" : "สร้างอีเวนต์"}
      </button>
    </ResultForm>
  );
}
