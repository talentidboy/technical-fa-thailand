import { LICENSE_TYPES } from "@/lib/constants";
import { FieldLabel, inputCls, textareaCls } from "@/components/admin/ui";

type Defaults = {
  name: string;
  email: string | null;
  telNo: string | null;
  affiliation: string | null;
  afcInstructorId: string | null;
  maxLevel: string | null;
  teachesCore: boolean;
  teachesGoalkeeper: boolean;
  teachesFitness: boolean;
  note: string | null;
  photoUrl: string | null;
};

// ช่องกรอกข้อมูลวิทยากร (ใช้ทั้งเพิ่มใหม่และแก้ไข) — วางใน <ResultForm> ของหน้านั้น
export function InstructorFields({ d }: { d?: Defaults }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
      <FieldLabel label="ชื่อ-นามสกุล" required className="sm:col-span-2">
        <input name="name" required defaultValue={d?.name} className={inputCls} />
      </FieldLabel>
      <FieldLabel label="อีเมล" hint="ใช้ส่งแจ้งเตือนเมื่อได้รับมอบหมาย และเป็นอีเมลเข้าสู่ระบบตั้งต้น">
        <input name="email" type="email" defaultValue={d?.email ?? ""} className={inputCls} />
      </FieldLabel>
      <FieldLabel label="เบอร์โทร">
        <input name="telNo" defaultValue={d?.telNo ?? ""} inputMode="tel" className={inputCls} />
      </FieldLabel>
      <FieldLabel label="สังกัด">
        <input name="affiliation" defaultValue={d?.affiliation ?? ""} placeholder="สมาคมกีฬาฟุตบอลแห่งประเทศไทย" className={inputCls} />
      </FieldLabel>
      <FieldLabel label="เลขวิทยากร AFC">
        <input name="afcInstructorId" defaultValue={d?.afcInstructorId ?? ""} className={inputCls} />
      </FieldLabel>
      <FieldLabel label="ระดับสูงสุดที่สอนได้">
        <select name="maxLevel" defaultValue={d?.maxLevel ?? ""} className={inputCls}>
          <option value="">ไม่ระบุ</option>
          {LICENSE_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </FieldLabel>
      <FieldLabel label={d?.photoUrl ? "รูปถ่าย (เลือกใหม่เพื่อแทนรูปเดิม)" : "รูปถ่าย"}>
        <input
          name="photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="block w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1 file:text-sm file:font-medium file:text-slate-700"
        />
      </FieldLabel>
      <fieldset className="sm:col-span-2">
        <legend className="mb-2 text-sm font-medium text-slate-700">หลักสูตรที่สอน</legend>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {[
            { name: "teachesCore", label: "AFC Core (G → PRO)", on: d?.teachesCore },
            { name: "teachesGoalkeeper", label: "ผู้รักษาประตู", on: d?.teachesGoalkeeper },
            { name: "teachesFitness", label: "ฟิตเนส", on: d?.teachesFitness },
          ].map((c) => (
            <label key={c.name} className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" name={c.name} defaultChecked={c.on} className="h-4 w-4 rounded border-slate-300 accent-[#04223a]" />
              {c.label}
            </label>
          ))}
        </div>
      </fieldset>
      <FieldLabel label="หมายเหตุ" className="sm:col-span-2">
        <textarea name="note" rows={2} defaultValue={d?.note ?? ""} className={textareaCls} />
      </FieldLabel>
    </div>
  );
}
