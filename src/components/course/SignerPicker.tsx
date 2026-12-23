import { ResultForm } from "@/components/ui/ResultForm";
import { FieldLabel, btn, inputCls } from "@/components/admin/ui";
import { SLOT_LABEL, SLOTS, type SignerChoice } from "@/lib/license/signatures";
import { saveSessionSigners } from "@/app/(admin)/course-sessions/[sessionId]/actions";

// เลือกลายเซ็น 3 ช่องของใบประกาศรุ่นนี้
export function SignerPicker({ sessionId, options, current }: { sessionId: number; options: { value: string; title: string; name: string }[]; current: SignerChoice }) {
  return (
    // key: บันทึกแล้วช่องเลือกตั้งต้นใหม่ตามค่าที่บันทึก
    <ResultForm key={JSON.stringify(current)} action={saveSessionSigners} successText="บันทึกลายเซ็นของรุ่นนี้แล้ว">
      <input type="hidden" name="sessionId" value={sessionId} />
      <div className="grid gap-4 sm:grid-cols-3">
        {SLOTS.map((slot) => (
          <FieldLabel key={slot} label={SLOT_LABEL[slot]}>
            <select name={`slot${slot}`} defaultValue={current[slot] ?? "auto"} className={inputCls}>
              <option value="auto">ตามวันที่ออกใบ (อัตโนมัติ)</option>
              {options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.name} — {o.title}
                </option>
              ))}
            </select>
          </FieldLabel>
        ))}
      </div>
      <button className={`${btn.secondary} mt-4`}>ใช้ลายเซ็นชุดนี้</button>
    </ResultForm>
  );
}
