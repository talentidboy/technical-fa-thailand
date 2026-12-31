import type { Metadata } from "next";
import { requireAcademy } from "@/lib/academy/portal";
import { loadStaff, loadTeams } from "@/lib/academy/data";
import { groupPeople, LICENCE_LEVELS, OFFICE_ROLES, STAFF_ROLES, TECH_ROLES, ageList } from "@/lib/academy/checks";
import { DOC_ACCEPT, docsEnabled } from "@/lib/academy/docs";
import { ResultForm } from "@/components/ui/ResultForm";
import { ConfirmSubmit } from "@/components/ui/ConfirmSubmit";
import { TextField, fieldClass } from "@/components/academy/AcademyShell";
import { addStaff, deleteDocument, deleteStaff, updateStaff } from "../actions";
import { Card, btn } from "@/components/academy/ManageUi";
import { DocumentLink } from "@/components/academy/EvidenceBits";
import { PortalTitle } from "@/components/academy/PortalUi";
import { BadgeCheck, ClipboardList, Clock, Pencil, Plus, Save, Trash2, TriangleAlert, UserPlus, Users } from "lucide-react";

export const metadata: Metadata = { title: "บุคลากร | พอร์ทัลอคาเดมี" };

type Staff = Awaited<ReturnType<typeof loadStaff>>[number];
type Part = "office" | "tech";

const ROLES: Record<Part, string[]> = { office: OFFICE_ROLES, tech: TECH_ROLES };
const DEFAULT_AGES = [8, 10, 12, 14, 16, 18];

function StaffFields({ part, ages, staff }: { part: Part; ages: number[]; staff?: Staff }) {
  const mine = ageList(staff?.ageGroups ?? null);
  const options = [...new Set([...ages, ...mine])].sort((a, b) => a - b);
  // ย้ายส่วนได้ตอนแก้ไข (เช่น ผู้ฝึกสอน → หัวหน้าอคาเดมี)
  const roles = staff ? [...ROLES[part], ...ROLES[part === "tech" ? "office" : "tech"]] : ROLES[part];
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-slate-700">
          หน้าที่<span className="text-red-500"> *</span>
        </span>
        <select name="role" required defaultValue={staff?.role ?? ""} className={fieldClass}>
          <option value="" disabled>
            เลือกหน้าที่
          </option>
          {roles.map((r) => (
            <option key={r} value={r}>
              {STAFF_ROLES[r]}
            </option>
          ))}
        </select>
      </label>
      <TextField label="ชื่อ-สกุล" name="name" defaultValue={staff?.name} hint="เว้นว่างได้ถ้ากรอก AFC ID หรือเลขที่ใบอนุญาตที่มีในฐานข้อมูล" />
      {part === "tech" && (
        <fieldset className="sm:col-span-2">
          <legend className="mb-1.5 text-sm font-medium text-slate-700">รุ่นอายุที่ดูแล · เลือกได้หลายรุ่น</legend>
          <div className="flex flex-wrap gap-2">
            {options.map((n) => (
              <label key={n} className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:border-[#9fd0f0] has-checked:border-[#1e96dc] has-checked:bg-[#e6f3fc] has-checked:font-semibold has-checked:text-[#0b1220]">
                <input type="checkbox" name="ageGroups" value={n} defaultChecked={mine.includes(n)} className="h-4 w-4 accent-[#1e96dc]" />U{n}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <TextField label="เบอร์โทรศัพท์" name="phone" type="tel" defaultValue={staff?.phone} />
      <TextField label="อีเมล" name="email" type="email" defaultValue={staff?.email} />

      <div className="grid gap-4 rounded-2xl bg-[#f4f8fc] p-4 sm:col-span-2 sm:grid-cols-2">
        <p className="text-sm font-bold text-[#0b1220] sm:col-span-2">
          ใบอนุญาตผู้ฝึกสอน
          {part === "office" && <span className="font-normal text-slate-500"> · จำเป็นเฉพาะหัวหน้าอคาเดมี</span>}
        </p>
        <div className="flex flex-col gap-1.5">
          <TextField
            label="AFC ID หรือเลขที่ใบอนุญาต"
            name="coachRef"
            placeholder="เช่น INTRO.4791/2024"
            hint={staff?.coachId ? "ผูกกับฐานข้อมูลผู้ฝึกสอนแล้ว — กรอกใหม่เพื่อเปลี่ยนคน" : staff?.certificateNo ? `แจ้งไว้: ${staff.certificateNo}` : "ระบบตรวจกับฐานข้อมูลของสมาคมฯ ให้"}
          />
          {staff?.coachId && (
            <label className="flex items-center gap-2 text-xs text-slate-500">
              <input type="checkbox" name="unlinkCoach" className="h-3.5 w-3.5 rounded border-slate-300" />
              ยกเลิกการผูกกับฐานข้อมูลผู้ฝึกสอน
            </label>
          )}
        </div>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-slate-700">ระดับใบอนุญาต</span>
          <select name="licence" defaultValue={staff?.licence ?? ""} className={fieldClass}>
            <option value="">ไม่มี</option>
            {Object.entries(LICENCE_LEVELS).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <div className="sm:col-span-2">
          {docsEnabled() ? (
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-slate-700">รูปหรือไฟล์ใบเซอร์</span>
              <input
                name="certificate"
                type="file"
                accept={DOC_ACCEPT}
                className={`${fieldClass} file:mr-3 file:rounded-md file:border-0 file:bg-[#1e96dc] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white`}
              />
            </label>
          ) : (
            <p className="text-xs text-amber-700">ระบบแนบไฟล์ยังไม่เปิดใช้งาน — แนบใบเซอร์ภายหลังได้</p>
          )}
          <p className="mt-1.5 text-xs text-slate-500">
            มีใบเซอร์จริงแต่ระบบหาไม่พบ: กรอกชื่อ-สกุล เลขที่ และระดับใบอนุญาต{docsEnabled() && " พร้อมแนบใบเซอร์"} แล้วบันทึกได้ — สมาคมฯ จะตรวจให้
          </p>
        </div>
      </div>
    </div>
  );
}

function LicenceChip({ s }: { s: Staff }) {
  const base = "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold";
  if (s.verifiedLicence)
    return (
      <span className={`${base} bg-emerald-50 text-emerald-700`}>
        <BadgeCheck className="h-3.5 w-3.5" />
        ยืนยันแล้ว {LICENCE_LEVELS[s.verifiedLicence]}
      </span>
    );
  if (s.coachId)
    return (
      <span className={`${base} bg-amber-50 text-amber-700`}>
        <TriangleAlert className="h-3.5 w-3.5" />
        ไม่พบใบอนุญาตที่ยังไม่หมดอายุ
      </span>
    );
  if (s.certificateNo)
    return (
      <span className={`${base} bg-amber-50 text-amber-700`}>
        <Clock className="h-3.5 w-3.5" />
        รอสมาคมฯ ตรวจใบเซอร์
      </span>
    );
  return null;
}

function StaffList({ staff, part, ages, empty }: { staff: Staff[]; part: Part; ages: number[]; empty: string }) {
  if (!staff.length) return <p className="px-6 py-8 text-center text-sm text-slate-500">{empty}</p>;
  return (
    <ul className="divide-y divide-slate-100">
      {staff.map((s) => (
        <li key={s.id}>
          <div className="flex flex-wrap items-center gap-3 px-5 py-3.5">
            <span aria-hidden className={`flex h-10 w-10 flex-none items-center justify-center rounded-full text-sm font-bold ${s.role === "HEAD" ? "bg-[#ffd426] text-[#0b1220]" : "bg-violet-50 text-violet-700"}`}>
              {s.name.trim().charAt(0) || "?"}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-[#0b1220]">{s.name}</p>
              <p className="text-xs text-slate-500">
                {STAFF_ROLES[s.role] ?? s.role}
                {s.licence && ` · แจ้ง ${LICENCE_LEVELS[s.licence] ?? s.licence}`}
                {s.certificateNo && ` · เลขที่ ${s.certificateNo}`}
              </p>
            </div>
            {ageList(s.ageGroups).map((n) => (
              <span key={n} className="rounded-full bg-[#e6f3fc] px-2.5 py-1 text-xs font-bold text-[#0b6cb0]">
                U{n}
              </span>
            ))}
            <LicenceChip s={s} />
            <ResultForm action={deleteStaff} quiet>
              <input type="hidden" name="id" value={s.id} />
              <ConfirmSubmit message={`ลบ ${s.name} ออกจากรายชื่อใช่ไหม?`} ariaLabel={`ลบ ${s.name}`} className="rounded-lg p-2 text-red-400 hover:bg-red-50 hover:text-red-600">
                <Trash2 className="h-4 w-4" />
              </ConfirmSubmit>
            </ResultForm>
          </div>
          <details className="border-t border-slate-100">
            <summary className="flex cursor-pointer items-center gap-1.5 px-5 py-2 text-xs font-bold text-[#0b6cb0] hover:bg-[#f4f8fc]">
              <Pencil className="h-3.5 w-3.5" />
              แก้ไข
            </summary>
            <div className="border-t border-slate-100 p-5">
              {s.documents.length > 0 && (
                <ul className="mb-4 space-y-1.5">
                  {s.documents.map((d) => (
                    <li key={d.id} className="flex items-center gap-2">
                      <DocumentLink doc={d} />
                      <ResultForm action={deleteDocument} quiet>
                        <input type="hidden" name="id" value={d.id} />
                        <ConfirmSubmit message={`ลบไฟล์ ${d.fileName} ใช่ไหม?`} ariaLabel={`ลบไฟล์ ${d.fileName}`} className="rounded p-1 text-red-400 hover:bg-red-50 hover:text-red-600">
                          <Trash2 className="h-3.5 w-3.5" />
                        </ConfirmSubmit>
                      </ResultForm>
                    </li>
                  ))}
                </ul>
              )}
              <ResultForm action={updateStaff}>
                <input type="hidden" name="id" value={s.id} />
                <StaffFields part={part} ages={ages} staff={s} />
                <button type="submit" className={`${btn.primary} mt-4`}>
                  <Save className="h-4 w-4" />
                  บันทึก
                </button>
              </ResultForm>
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}

function AddStaff({ part, ages, label }: { part: Part; ages: number[]; label: string }) {
  return (
    <details className="border-t border-slate-200">
      <summary className="flex cursor-pointer items-center gap-2 px-5 py-3.5 text-sm font-bold text-[#0b6cb0] hover:bg-[#f4f8fc]">
        <UserPlus className="h-4 w-4" />
        {label}
      </summary>
      <ResultForm action={addStaff} resetOnSuccess successText="เพิ่มแล้ว" className="border-t border-slate-100 p-5">
        <StaffFields part={part} ages={ages} />
        <button type="submit" className={`${btn.primary} mt-4`}>
          <Plus className="h-4 w-4" />
          บันทึกรายชื่อ
        </button>
      </ResultForm>
    </details>
  );
}

// บุคลากร 2 ส่วน: ส่วนบริหาร (หัวหน้า ผู้ประสานงาน เจ้าหน้าที่) · ส่วนเทคนิค (ผู้ฝึกสอนแต่ละรุ่นอายุ)
export default async function PortalStaffPage() {
  const { member } = await requireAcademy();
  const [staff, teams] = await Promise.all([loadStaff(member.academyId), loadTeams(member.academyId)]);
  const tech = staff.filter((s) => TECH_ROLES.includes(s.role));
  const office = staff.filter((s) => !TECH_ROLES.includes(s.role));
  const teamAges = [...new Set(teams.map((t) => t.ageGroup))].sort((a, b) => a - b);
  const ages = teamAges.length ? teamAges : DEFAULT_AGES;

  return (
    <div className="space-y-6">
      <PortalTitle title="บุคลากร" description="แบ่งเป็นส่วนบริหารและส่วนเทคนิค — ใช้ตรวจเกณฑ์หัวหน้าอคาเดมี (1.1.3) และผู้ฝึกสอน (1.3.1) · คนเดียวกันหลายหน้าที่นับเป็น 1 คน" />

      <Card title={`ส่วนบริหาร (${groupPeople(office).length} คน)`} icon={Users} tone="violet" flush>
        <StaffList staff={office} part="office" ages={ages} empty="ยังไม่มีรายชื่อ — เริ่มจากหัวหน้าอคาเดมีและผู้ประสานงาน" />
        <AddStaff part="office" ages={ages} label="เพิ่มส่วนบริหาร / ผู้ประสานงาน" />
      </Card>

      <Card title={`ส่วนเทคนิค (${groupPeople(tech).length} คน)`} icon={ClipboardList} tone="sky" flush>
        {teamAges.length > 0 && (
          <div className="grid gap-2 border-b border-slate-200 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {teamAges.map((n) => {
              const names = tech.filter((s) => ageList(s.ageGroups).includes(n)).map((s) => s.name);
              return (
                <p key={n} className="flex items-start gap-3 rounded-xl bg-[#f4f8fc] px-3 py-2.5 text-sm">
                  <span className="flex-none font-bold text-[#0b6cb0]">U{n}</span>
                  <span className={names.length ? "text-slate-700" : "font-semibold text-amber-700"}>{names.length ? names.join(", ") : "ยังไม่มีผู้ฝึกสอน"}</span>
                </p>
              );
            })}
          </div>
        )}
        <StaffList staff={tech} part="tech" ages={ages} empty="ยังไม่มีผู้ฝึกสอน" />
        <AddStaff part="tech" ages={ages} label="เพิ่มผู้ฝึกสอน" />
      </Card>
    </div>
  );
}
