import { FEET, POSITIONS, posList } from "@/lib/talent-id/constants";
import { Field, T } from "./TidUi";

// ช่องข้อมูลนักกีฬา (ใช้ร่วมกัน: สมัครบัญชีนักกีฬา · นักกีฬาแก้ข้อมูลเอง · เจ้าหน้าที่เพิ่ม/แก้)
type P = {
  firstName?: string;
  lastName?: string;
  nickname?: string | null;
  nameEn?: string | null;
  gender?: string;
  dob?: Date | null;
  position?: string | null;
  position2?: string | null;
  foot?: string | null;
  heightCm?: number | null;
  weightKg?: number | null;
  club?: string | null;
  school?: string | null;
  province?: string | null;
  phone?: string | null;
  guardianName?: string | null;
  guardianPhone?: string | null;
  email?: string | null;
  lineId?: string | null;
  nationalId?: string | null;
};
const ymd = (d?: Date | null) => (d ? d.toISOString().slice(0, 10) : "");

// staff = เจ้าหน้าที่กรอก: วันเกิดไม่บังคับ (กรอกแค่ปีเกิดได้)
export function PlayerFields({
  p = {},
  gender = "edit",
  requireGuardian = false,
  staff = false,
}: {
  p?: P & { birthYear?: number | null };
  gender?: "edit" | "fixed";
  requireGuardian?: boolean;
  staff?: boolean;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {staff && (
        <Field label="เลขบัตรประชาชน 13 หลัก (ชื่อผู้ใช้เข้าสู่ระบบ)" className="sm:col-span-2">
          <input name="nationalId" inputMode="numeric" defaultValue={p.nationalId ?? ""} className={T.input} />
        </Field>
      )}
      <Field label="ชื่อ *">
        <input name="firstName" required defaultValue={p.firstName} className={T.input} />
      </Field>
      <Field label="นามสกุล *">
        <input name="lastName" required defaultValue={p.lastName} className={T.input} />
      </Field>
      <Field label="ชื่อเล่น">
        <input name="nickname" defaultValue={p.nickname ?? ""} className={T.input} />
      </Field>
      <Field label="ชื่อภาษาอังกฤษ">
        <input name="nameEn" defaultValue={p.nameEn ?? ""} className={T.input} />
      </Field>
      {gender === "edit" && (
        <Field label="เพศ *">
          <select name="gender" required defaultValue={p.gender ?? ""} className={T.input}>
            <option value="" disabled>
              เลือก
            </option>
            <option value="M">ชาย</option>
            <option value="F">หญิง</option>
          </select>
        </Field>
      )}
      <Field label={staff ? "วันเกิด" : "วันเกิด *"}>
        <input name="dob" type="date" required={!staff} defaultValue={ymd(p.dob)} className={T.input} />
      </Field>
      {staff && (
        <Field label="หรือปีเกิด (พ.ศ.)">
          <input name="birthYear" type="number" defaultValue={p.birthYear ? p.birthYear + 543 : ""} placeholder="2554" className={T.input} />
        </Field>
      )}
      <Field label="ตำแหน่งหลัก">
        <select name="position" defaultValue={p.position ?? ""} className={T.input}>
          <option value="">—</option>
          {Object.entries(POSITIONS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </Field>
      <fieldset className="sm:col-span-2">
        <legend className={T.label}>ตำแหน่งรอง (เลือกได้หลายตำแหน่ง)</legend>
        <div className="grid gap-x-4 sm:grid-cols-2">
          {Object.entries(POSITIONS).map(([k, v]) => (
            <label key={k} className="flex min-h-10 items-center gap-2.5 text-sm">
              <input type="checkbox" name="position2" value={k} defaultChecked={posList(p.position2).includes(k)} className={T.check} />
              {v}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="เท้าถนัด">
        <select name="foot" defaultValue={p.foot ?? ""} className={T.input}>
          <option value="">—</option>
          {Object.entries(FEET).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="ส่วนสูง (ซม.)">
          <input name="heightCm" type="number" min={90} max={230} defaultValue={p.heightCm ?? ""} className={T.input} />
        </Field>
        <Field label="น้ำหนัก (กก.)">
          <input name="weightKg" type="number" min={15} max={150} defaultValue={p.weightKg ?? ""} className={T.input} />
        </Field>
      </div>
      <Field label="สโมสร / อะคาเดมี">
        <input name="club" defaultValue={p.club ?? ""} className={T.input} />
      </Field>
      <Field label="โรงเรียน">
        <input name="school" defaultValue={p.school ?? ""} className={T.input} />
      </Field>
      <Field label="จังหวัด">
        <input name="province" defaultValue={p.province ?? ""} className={T.input} />
      </Field>
      <Field label="เบอร์โทรนักกีฬา">
        <input name="phone" type="tel" defaultValue={p.phone ?? ""} className={T.input} />
      </Field>
      <Field label={`ชื่อผู้ปกครอง${requireGuardian ? " *" : ""}`}>
        <input name="guardianName" required={requireGuardian} defaultValue={p.guardianName ?? ""} className={T.input} />
      </Field>
      <Field label={`เบอร์โทรผู้ปกครอง${requireGuardian ? " *" : ""}`}>
        <input name="guardianPhone" type="tel" required={requireGuardian} defaultValue={p.guardianPhone ?? ""} className={T.input} />
      </Field>
      <Field label="อีเมลติดต่อ">
        <input name="email" type="email" autoComplete="email" defaultValue={p.email ?? ""} className={T.input} />
      </Field>
      <Field label="ไอดีไลน์">
        <input name="lineId" defaultValue={p.lineId ?? ""} className={T.input} />
      </Field>
    </div>
  );
}
