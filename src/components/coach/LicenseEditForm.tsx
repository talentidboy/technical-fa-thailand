import { ResultForm } from "@/components/ui/ResultForm";
import { updateLicenseRecord } from "@/app/(admin)/coaches/[id]/actions";
import { btn, inputSmCls } from "@/components/admin/ui";

const day = (d: Date | null) => (d ? d.toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" }) : "");
const field = `w-full ${inputSmCls}`;

// ปุ่ม "แก้ไข" ใบอนุญาต (แอดมิน) — กดแล้วฟอร์มแก้เลขที่ใบ / วันที่ออก / วันหมดอายุ กางลงในแถวเดิม
// (ไม่ใช้แผงลอย เพราะตารางที่เลื่อนแนวนอนได้จะตัดแผงที่ล้นออกไป)
export function LicenseEditForm({ record }: { record: { id: number; certificateNo: string | null; issueDate: Date | null; expireDate: Date | null } }) {
  return (
    <details className="group">
      <summary aria-label="แก้ไขใบอนุญาต" title="แก้ไขเลขที่ใบและวันที่" className={`${btn.small} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
        แก้ไข
      </summary>
      <ResultForm action={updateLicenseRecord} className="mt-2 w-80 max-w-full space-y-3 rounded-xl bg-adm-bg p-4">
        <input type="hidden" name="id" value={record.id} />
        <label className="block text-sm font-medium">
          เลขที่ใบอนุญาต
          <input name="certificateNo" defaultValue={record.certificateNo ?? ""} placeholder="เช่น C-24/0012" className={`${field} mt-1`} />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block text-sm font-medium">
            วันที่ออกใบ
            <input name="issueDate" type="date" defaultValue={day(record.issueDate)} className={`${field} mt-1`} />
          </label>
          <label className="block text-sm font-medium">
            วันหมดอายุ
            <input name="expireDate" type="date" defaultValue={day(record.expireDate)} className={`${field} mt-1`} />
          </label>
        </div>
        <button type="submit" className={btn.smallPrimary}>
          บันทึก
        </button>
      </ResultForm>
    </details>
  );
}
