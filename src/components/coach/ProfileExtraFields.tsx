import { Field, SelectField } from "@/components/ui/FormField";
import { inputCls, textareaCls } from "@/components/admin/ui";
import { EDUCATION_LEVELS, ENGLISH_LEVELS, RELIGIONS, type ExtraProfile } from "@/lib/coach/profile-fields";

// ช่องข้อมูลส่วนตัวตามใบสมัครอบรม — ใช้ทั้งหน้าตั้งค่าของโค้ช (required = แสดงเครื่องหมาย *) และหน้าแก้ไขของแอดมิน
// ไม่บังคับที่เบราว์เซอร์ เพื่อให้บันทึกทีละส่วนได้ · ความครบถ้วนตรวจตอนสมัคร (applicationCompleteness)
const v = (x: string | null) => x ?? undefined;
const star = (label: string, on: boolean) => (on ? `${label} *` : label);

export function AddressLineFields({ c, mark = false }: { c: ExtraProfile; mark?: boolean }) {
  return (
    <>
      <Field label={star("บ้านเลขที่", mark)} name="houseNo" defaultValue={v(c.houseNo)} placeholder="88/12" maxLength={150} />
      <Field label="หมู่" name="moo" defaultValue={v(c.moo)} placeholder="ไม่มีเว้นว่างได้" maxLength={150} />
      <Field label="ซอย" name="soi" defaultValue={v(c.soi)} placeholder="ไม่มีเว้นว่างได้" maxLength={150} />
      <Field label="ถนน" name="road" defaultValue={v(c.road)} placeholder="ไม่มีเว้นว่างได้" maxLength={150} />
    </>
  );
}

export function PersonalFields({ c, mark = false }: { c: ExtraProfile; mark?: boolean }) {
  return (
    <>
      <Field label={star("เชื้อชาติ", mark)} name="race" defaultValue={v(c.race)} placeholder="ไทย" maxLength={150} />
      <SelectField label={star("ศาสนา", mark)} name="religion" options={RELIGIONS} defaultValue={v(c.religion)} />
    </>
  );
}

export function WorkFields({ c, mark = false }: { c: ExtraProfile; mark?: boolean }) {
  return (
    <>
      <SelectField label={star("ระดับการศึกษาสูงสุด", mark)} name="educationLevel" options={EDUCATION_LEVELS} defaultValue={v(c.educationLevel)} />
      <Field label="สาขาที่จบ" name="educationField" defaultValue={v(c.educationField)} placeholder="วิทยาศาสตร์การกีฬา" maxLength={150} />
      <Field label={star("ตำแหน่งงานปัจจุบัน", mark)} name="occupation" defaultValue={v(c.occupation)} placeholder="ผู้ฝึกสอนฟุตบอล" maxLength={150} />
      <Field label={star("องค์กร / สโมสรปัจจุบัน", mark)} name="currentClub" defaultValue={v(c.currentClub)} placeholder="ถ้าไม่มี พิมพ์ว่า ไม่มี" maxLength={150} />
    </>
  );
}

export function EnglishFields({ c, mark = false }: { c: ExtraProfile; mark?: boolean }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{star("ความรู้ด้านภาษาอังกฤษ", mark)}</legend>
      <div className="grid gap-3 sm:grid-cols-3">
        {(
          [
            ["englishSpeaking", "พูด"],
            ["englishReading", "อ่าน"],
            ["englishWriting", "เขียน"],
          ] as const
        ).map(([name, label]) => (
          <div key={name} role="radiogroup" aria-label={`ภาษาอังกฤษ: ${label}`}>
            <p className="mb-1.5 text-sm text-adm-soft">{label}</p>
            <ChoiceRow name={name} options={ENGLISH_LEVELS} value={c[name]} />
          </div>
        ))}
      </div>
    </fieldset>
  );
}

// ตัวเลือกเรียงแถวเดียว กดเลือกได้ทันที
export function ChoiceRow({ name, options, value, required = false }: { name: string; options: { value: string; label: string }[]; value?: string | null; required?: boolean }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <label
          key={o.value}
          className="relative inline-flex h-11 min-w-13 flex-1 cursor-pointer items-center justify-center rounded-xl border border-[#d3dae4] bg-white px-2.5 text-[15px] font-medium transition-colors hover:border-[#b4bfce] has-checked:border-adm-blue has-checked:bg-adm-blue has-checked:text-white has-focus-visible:ring-3 has-focus-visible:ring-adm-blue/25"
        >
          <input type="radio" name={name} value={o.value} defaultChecked={value === o.value} required={required} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
          {o.label}
        </label>
      ))}
    </div>
  );
}

export function HealthFields({ c, mark = false }: { c: ExtraProfile; mark?: boolean }) {
  return (
    <>
      <label className="flex flex-col gap-1.5 sm:col-span-full">
        <span className="text-sm font-medium">{star("โรคประจำตัว / ปัญหาสุขภาพ", mark)}</span>
        <textarea name="medicalNotes" rows={2} maxLength={500} defaultValue={v(c.medicalNotes)} placeholder="ถ้าไม่มี พิมพ์ว่า ไม่มี" className={textareaCls} />
      </label>
      <Field label={star("ผู้ติดต่อกรณีฉุกเฉิน", mark)} name="emergencyName" defaultValue={v(c.emergencyName)} placeholder="ชื่อ-นามสกุล" maxLength={150} />
      <Field label="ความสัมพันธ์" name="emergencyRelation" defaultValue={v(c.emergencyRelation)} placeholder="มารดา" maxLength={150} />
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">{star("เบอร์โทรผู้ติดต่อฉุกเฉิน", mark)}</span>
        <input name="emergencyTel" type="tel" defaultValue={v(c.emergencyTel)} placeholder="08x-xxx-xxxx" maxLength={30} className={inputCls} />
      </label>
    </>
  );
}
