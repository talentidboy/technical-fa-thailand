"use client";

import { startTransition as startAction, useActionState, useState } from "react";
import { Loader2, Plus, Save, X } from "lucide-react";
import { openCourseSession, updateCourseSession, type FormResult } from "@/app/(admin)/course-sessions/actions";
import { FieldLabel, Panel, btn, cardCls, inputCls, textareaCls } from "@/components/admin/ui";

export type SessionDefaults = {
  id: number;
  courseTitle: string;
  name: string;
  venue: string;
  mapUrl: string;
  capacity: string;
  totalHours: string;
  fee: string;
  startDate: string;
  endDate: string;
  applicationOpenDate: string;
  applicationDeadline: string;
  confirmDays: string;
  description: string;
  schedule: string;
  qualifications: string;
  documents: string;
  contactName: string;
  contactTel: string;
  contactLine: string;
  instructorsNeeded: string;
};

const LEVELS = ["G", "C", "B", "A", "PRO"];
type Role = "LEAD" | "ASSISTANT";

// ฟอร์มเปิดรุ่นอบรม (เลือกระดับ → ระบบสร้างหลักสูตรให้เอง) และแก้ไขรายละเอียดรุ่นเดิม (ส่ง defaults มา)
// บังคับเฉพาะหลักสูตรกับชื่อรุ่น — ช่องอื่นเว้นไว้แล้วกลับมาแก้ภายหลังได้
export function SessionForm({
  generalCourses = [],
  instructors = [],
  defaults,
  suggestedName,
}: {
  generalCourses?: { id: number; title: string }[];
  instructors?: { id: number; name: string; maxLevel: string | null }[];
  defaults?: SessionDefaults;
  suggestedName?: string;
}) {
  const [state, action, pending] = useActionState<FormResult, FormData>(defaults ? updateCourseSession : openCourseSession, null);
  const [course, setCourse] = useState("C");
  const [team, setTeam] = useState<{ id: number; role: Role }[]>([]);
  const nameOf = (id: number) => instructors.find((i) => i.id === id);
  const left = instructors.filter((i) => !team.some((t) => t.id === i.id));

  const text = (name: Exclude<keyof SessionDefaults, "id" | "courseTitle">, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input name={name} defaultValue={defaults?.[name]} className={inputCls} {...props} />
  );
  const area = (name: "description" | "schedule" | "qualifications" | "documents", placeholder: string, rows = 4) => (
    <textarea name={name} rows={rows} defaultValue={defaults?.[name]} placeholder={placeholder} className={textareaCls} />
  );

  return (
    // ส่งเองแทน action={...}: React ล้างช่องที่กรอกทุกครั้งที่ส่งด้วย action แม้บันทึกไม่ผ่าน
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startAction(() => action(fd));
      }}
      className="space-y-6"
    >
      {defaults && <input type="hidden" name="id" value={defaults.id} />}

      <Panel title="หลักสูตรและรุ่น">
        <div className="space-y-5">
          {defaults ? (
            <p className="text-[15px] text-adm-soft">
              หลักสูตร <b className="text-adm-ink">{defaults.courseTitle}</b>
            </p>
          ) : (
            <div>
              <p className="mb-2 text-sm font-medium text-adm-ink">หลักสูตร</p>
              <div className="flex flex-wrap gap-2">
                {LEVELS.map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setCourse(l)}
                    aria-pressed={course === l}
                    className={`h-11 min-w-16 rounded-xl px-4 text-[15px] font-semibold ${course === l ? "bg-adm-blue text-white" : "bg-white text-adm-ink ring-1 ring-inset ring-adm-line hover:bg-adm-bg"}`}
                  >
                    {l}
                  </button>
                ))}
                <div className="w-full sm:w-80">
                  <select value={LEVELS.includes(course) ? "" : course} onChange={(e) => setCourse(e.target.value || "C")} className={inputCls} aria-label="หรือเลือกหลักสูตรอบรมทั่วไป">
                    <option value="">หรือ อบรมทั่วไป (ไม่ออกใบอนุญาต)</option>
                    {generalCourses.map((c) => (
                      <option key={c.id} value={`course:${c.id}`}>
                        {c.title}
                      </option>
                    ))}
                    <option value="general:new">+ หลักสูตรอบรมทั่วไปใหม่</option>
                  </select>
                </div>
              </div>
              <input type="hidden" name="course" value={course} />
              {course === "general:new" && <input name="generalTitle" required placeholder="ชื่อหลักสูตร เช่น Futsal Level 1" aria-label="ชื่อหลักสูตร" className={`${inputCls} mt-3`} />}
            </div>
          )}
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <FieldLabel label="ชื่อรุ่น">
              <input name="name" required defaultValue={defaults?.name ?? suggestedName} placeholder="รุ่นที่ 1/2570" className={inputCls} />
            </FieldLabel>
            <FieldLabel label="รับกี่คน">{text("capacity", { type: "number", min: 1, placeholder: "ไม่จำกัด" })}</FieldLabel>
            <FieldLabel label="จำนวนชั่วโมงอบรม">{text("totalHours", { type: "number", min: 1, placeholder: "เช่น 96" })}</FieldLabel>
            <FieldLabel label="ค่าใช้จ่าย">{text("fee", { placeholder: "เช่น 5,000 บาท หรือ ไม่มี", maxLength: 200 })}</FieldLabel>
          </div>
        </div>
      </Panel>

      <Panel title="วันและสถานที่">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <FieldLabel label="เปิดรับสมัคร">{text("applicationOpenDate", { type: "date" })}</FieldLabel>
          <FieldLabel label="ปิดรับสมัคร">{text("applicationDeadline", { type: "date" })}</FieldLabel>
          <FieldLabel label="เริ่มอบรม">{text("startDate", { type: "date" })}</FieldLabel>
          <FieldLabel label="อบรมวันสุดท้าย">{text("endDate", { type: "date" })}</FieldLabel>
        </div>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <FieldLabel label="สถานที่อบรม">{text("venue", { placeholder: "เช่น ศูนย์ฝึกฟุตบอลแห่งชาติ หนองจอก" })}</FieldLabel>
          <FieldLabel label="ลิงก์แผนที่">{text("mapUrl", { type: "url", placeholder: "https://maps.app.goo.gl/..." })}</FieldLabel>
        </div>
      </Panel>

      <Panel title="รายละเอียดที่ผู้สมัครเห็น" description="แสดงในหน้าสมัคร — ขึ้นบรรทัดใหม่ได้">
        <div className="grid gap-5 lg:grid-cols-2">
          <FieldLabel label="เกี่ยวกับหลักสูตร">{area("description", "เนื้อหาที่เรียน และสิ่งที่ผู้เข้าอบรมจะได้")}</FieldLabel>
          <FieldLabel label="กำหนดการ">{area("schedule", "วันที่ 1 08:30 ลงทะเบียน\nวันที่ 1 09:00 ภาคทฤษฎี")}</FieldLabel>
          <FieldLabel label="คุณสมบัติผู้สมัคร">{area("qualifications", "เช่น ถือใบอนุญาตระดับ C มาแล้วไม่น้อยกว่า 1 ปี")}</FieldLabel>
          <FieldLabel label="เอกสารและสิ่งที่ต้องเตรียม">{area("documents", "เช่น สำเนาบัตรประชาชน ใบรับรองแพทย์ ชุดฝึกซ้อม")}</FieldLabel>
        </div>
        <div className="mt-5 grid gap-5 sm:grid-cols-3">
          <FieldLabel label="ผู้ประสานงาน">{text("contactName", { maxLength: 200 })}</FieldLabel>
          <FieldLabel label="เบอร์โทร">{text("contactTel", { type: "tel", maxLength: 50 })}</FieldLabel>
          <FieldLabel label="LINE">{text("contactLine", { maxLength: 100 })}</FieldLabel>
        </div>
      </Panel>

      <Panel title="วิทยากร" description={defaults ? "เลือกหรือเปลี่ยนตัววิทยากรได้ในขั้นที่ 2 ของรุ่น" : "ผู้สมัครเห็นชื่อวิทยากรในหน้าสมัคร · ยังไม่รู้ว่าใครสอน เว้นไว้ก่อนได้"}>
        <div className="space-y-4">
          {!defaults && (
            <>
              {team.length > 0 && (
                <ul className="divide-y divide-adm-line rounded-xl ring-1 ring-adm-line">
                  {team.map((t) => (
                    <li key={t.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                      <span className="min-w-40 flex-1 text-[15px] font-medium text-adm-ink">{nameOf(t.id)?.name}</span>
                      <select
                        aria-label={`บทบาทของ ${nameOf(t.id)?.name}`}
                        value={t.role}
                        // วิทยากรหลักมีได้คนเดียว (ชื่อลงในใบอนุญาต)
                        onChange={(e) => {
                          const role = e.target.value as Role;
                          setTeam((p) => p.map((x) => (x.id === t.id ? { ...x, role } : role === "LEAD" ? { ...x, role: "ASSISTANT" } : x)));
                        }}
                        className="h-11 rounded-xl border border-[#d3dae4] bg-white px-3 text-[15px]"
                      >
                        <option value="LEAD">วิทยากรหลัก</option>
                        <option value="ASSISTANT">วิทยากรร่วม</option>
                      </select>
                      <button type="button" aria-label={`เอา ${nameOf(t.id)?.name} ออก`} onClick={() => setTeam((p) => p.filter((x) => x.id !== t.id))} className="flex h-11 w-11 items-center justify-center rounded-xl text-adm-soft hover:bg-red-50 hover:text-red-600">
                        <X className="h-5 w-5" />
                      </button>
                      <input type="hidden" name="instructor" value={`${t.id}:${t.role}`} />
                    </li>
                  ))}
                </ul>
              )}
              <select
                aria-label="เพิ่มวิทยากร"
                value=""
                onChange={(e) => {
                  const id = Number(e.target.value);
                  if (id) setTeam((p) => [...p, { id, role: p.some((x) => x.role === "LEAD") ? "ASSISTANT" : "LEAD" }]);
                }}
                className={inputCls}
              >
                <option value="">{left.length ? "+ เพิ่มวิทยากร" : instructors.length ? "เลือกครบทุกคนแล้ว" : "ยังไม่มีวิทยากรในระบบ — เพิ่มได้ที่เมนูวิทยากร"}</option>
                {left.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name}
                    {i.maxLevel ? ` (${i.maxLevel})` : ""}
                  </option>
                ))}
              </select>
            </>
          )}
          <div className="max-w-60">
            <FieldLabel label="ต้องการวิทยากรกี่คน">{text("instructorsNeeded", { type: "number", min: 1, max: 30, placeholder: "ไม่กำหนด" })}</FieldLabel>
          </div>
        </div>
      </Panel>

      <Panel title="การยืนยันเข้าร่วม" description="เมื่อคัดเลือกแล้ว ระบบส่งอีเมลให้ผู้สมัครกดยืนยันว่ามาอบรมได้หรือไม่">
        <div className="max-w-60">
          <FieldLabel label="ให้ยืนยันภายใน (วัน)">
            <input name="confirmDays" type="number" min={1} max={60} defaultValue={defaults?.confirmDays ?? "3"} className={inputCls} />
          </FieldLabel>
        </div>
      </Panel>

      <div className={`sticky bottom-4 z-20 flex flex-wrap items-center gap-3 p-3 pl-6 ${cardCls} shadow-lg`}>
        <p role={state ? "alert" : undefined} className={`mr-auto text-[15px] ${state ? "font-medium text-red-700" : "text-adm-soft"}`}>
          {state ? state.error : "ช่องที่ยังไม่รู้ เว้นไว้แล้วกลับมาแก้ได้"}
        </p>
        <button type="submit" disabled={pending} className={btn.primary}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : defaults ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {defaults ? "บันทึก" : "เปิดรับสมัครรุ่นนี้"}
        </button>
      </div>
    </form>
  );
}
