import { Thumb } from "@/components/ui/Thumb";
import { coachInitial } from "@/lib/coach/name";
import { requireCoach } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logout } from "@/app/login/actions";
import { updateMyProfile } from "../actions";
import { changeMyPassword } from "./actions";
import { Field, SelectField } from "@/components/ui/FormField";
import { ThaiAddressFields } from "@/components/ui/ThaiAddressFields";
import { ChangePasswordForm } from "@/components/ui/ChangePasswordForm";
import { GENDER_OPTIONS } from "@/lib/constants";
import { getCountryOptions, getFlagEmoji } from "@/lib/geo/countries";
import { getProvinceOptions, getDistrictOptions, getSubdistrictOptions } from "@/lib/geo/thai-address";
import { LogOut } from "lucide-react";
import { Callout, PageHeader, Panel, btn, inputCls } from "@/components/admin/ui";
import { Notice } from "@/components/coach/CoachUi";
import { ThaiDateSelect, ThaiFileInput } from "@/components/ui/ThaiInputs";
import { ResultForm } from "@/components/ui/ResultForm";
import { AddressLineFields, EnglishFields, HealthFields, PersonalFields, WorkFields } from "@/components/coach/ProfileExtraFields";
import { applicationCompleteness } from "@/lib/coach/profile-completeness";
import { parseId } from "@/lib/route-id";

function formatDate(date: Date | null) {
  if (!date) return "-";
  return date.toLocaleDateString("th-TH", { year: "numeric", month: "long", day: "numeric" });
}

// แสดงเลขบัตรแค่ 4 ตัวท้าย (ข้อมูลอ่อนไหว)
function maskId(value: string | null) {
  if (!value) return "-";
  const digits = value.replace(/\s|-/g, "");
  return digits.length <= 4 ? "••••" : `${"•".repeat(Math.max(0, digits.length - 4))}${digits.slice(-4)}`;
}

const SECTIONS = [
  { id: "profile", label: "ข้อมูลส่วนตัว" },
  { id: "address", label: "ที่อยู่ปัจจุบัน" },
  { id: "education", label: "การศึกษาและงาน" },
  { id: "health", label: "สุขภาพและผู้ติดต่อฉุกเฉิน" },
  { id: "identity", label: "ข้อมูลยืนยันตัวตน" },
  { id: "work", label: "ประวัติการทำงาน" },
  { id: "security", label: "บัญชีและรหัสผ่าน" },
];

// ตั้งค่า — รวมข้อมูลทุกอย่างของผู้ฝึกสอนไว้ที่เดียว: แก้ไขข้อมูลส่วนตัว, ดูข้อมูลยืนยันตัวตน, บัญชี/เปลี่ยนรหัสผ่าน
export default async function CoachSettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string; apply?: string }> }) {
  const user = await requireCoach();
  const { saved, apply: applyRaw } = await searchParams;
  const apply = parseId(applyRaw ?? "");
  const coach = await prisma.coach.findUnique({ where: { id: user.coachId! }, include: { employments: { orderBy: { createdAt: "desc" } } } });
  if (!coach) return <p className="text-sm text-red-600">ไม่พบข้อมูลผู้ฝึกสอนของคุณ</p>;

  const { missing } = applicationCompleteness(coach);
  const needsId = !coach.idNumber && !coach.passportNumber;

  const countryOptions = getCountryOptions().map((c) => ({ value: c.code, label: `${getFlagEmoji(c.code) ?? ""} ${c.nameTh}`.trim() }));
  const provinces = getProvinceOptions();
  const initialDistricts = coach.provinceCode ? getDistrictOptions(coach.provinceCode) : [];
  const initialSubdistricts = coach.districtCode ? getSubdistrictOptions(coach.districtCode) : [];

  return (
    <div>
      <PageHeader title="ตั้งค่า" description="ข้อมูลส่วนตัว ข้อมูลยืนยันตัวตน และรหัสผ่านของคุณ" />

      <div className="grid gap-8 lg:grid-cols-[13rem_minmax(0,1fr)]">
        {/* เมนูหมวด — จอใหญ่ติดด้านซ้าย (จอเล็กเลื่อนลงอ่านได้เลย) */}
        <nav aria-label="หมวดการตั้งค่า" className="hidden lg:sticky lg:top-26 lg:block lg:self-start">
          {SECTIONS.map(({ id, label }) => (
            <a key={id} href={`#${id}`} className="flex min-h-11 items-center rounded-xl px-4 text-[15px] font-medium text-adm-soft transition-colors hover:bg-white hover:text-adm-ink">
              {label}
            </a>
          ))}
        </nav>

        <div className="min-w-0 space-y-6">
          {saved === "profile" && <Notice tone="good">บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว</Notice>}

          {missing.length > 0 && (
            <Callout tone="warn" title={apply ? `กรอกข้อมูลอีก ${missing.length} เรื่องก่อนสมัครอบรม` : `ยังขาดอีก ${missing.length} เรื่องจึงจะสมัครอบรมได้`}>
              {missing.map((m) => m.label).join(", ")}
            </Callout>
          )}
          {missing.length === 0 && <Notice tone="good">ข้อมูลครบแล้ว สมัครอบรมได้ทุกรุ่นที่ตรงกับระดับของคุณ</Notice>}

          <ResultForm action={updateMyProfile} className="space-y-6">
            {apply && <input type="hidden" name="apply" value={apply} />}

            <Panel id="profile" className="scroll-mt-24" title="ข้อมูลส่วนตัว" description="กรอกครั้งเดียว ใช้สมัครได้ทุกรุ่น · ช่องที่มี * ต้องกรอกก่อนสมัครอบรม">
              <div className="mb-6 flex flex-wrap items-center gap-4">
                {coach.photoUrl ? (
                  <Thumb width={80} height={80} src={coach.photoUrl} alt="" className="h-20 w-20 rounded-2xl object-cover" />
                ) : (
                  <span className="flex h-20 w-20 items-center justify-center rounded-2xl bg-adm-tint text-3xl font-semibold text-adm-blue">{coachInitial(coach)}</span>
                )}
                <label className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span className="text-sm font-medium">
                    รูปถ่ายหน้าตรง ชุดสุภาพ * {coach.photoUrl && <span className="font-normal text-adm-faint">(เลือกไฟล์ใหม่เพื่อแทนรูปเดิม)</span>}
                  </span>
                  <ThaiFileInput name="photo" accept="image/jpeg,image/png,image/webp" />
                </label>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="ชื่อ (อังกฤษ ตามบัตรประชาชน) *" name="nameEn" defaultValue={coach.nameEn ?? undefined} placeholder="SOMCHAI" />
                <Field label="นามสกุล (อังกฤษ ตามบัตรประชาชน) *" name="familyNameEn" defaultValue={coach.familyNameEn ?? undefined} placeholder="JAIDEE" />
                {needsId && (
                  <>
                    <Field label="เลขบัตรประชาชน *" name="idNumber" inputMode="numeric" maxLength={17} placeholder="13 หลัก" />
                    <Field label="หรือเลขพาสปอร์ต (ชาวต่างชาติ)" name="passportNumber" maxLength={20} />
                  </>
                )}
                {!coach.dob && (
                  <label className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium">วันเกิด *</span>
                    <ThaiDateSelect name="dob" selectClassName={`${inputCls} px-2.5!`} />
                  </label>
                )}
                <SelectField label="เพศ *" name="gender" options={GENDER_OPTIONS} defaultValue={coach.gender ?? undefined} />
                <SelectField label="สัญชาติ *" name="nationalityCode" options={countryOptions} defaultValue={coach.nationalityCode ?? undefined} />
                <PersonalFields c={coach} mark />
                <Field label="เบอร์โทร" name="telNo" required defaultValue={coach.telNo ?? undefined} inputMode="tel" />
                <Field label="อีเมล (รับแจ้งเตือนและผลการสมัคร) *" name="email" type="email" defaultValue={coach.email ?? undefined} placeholder="name@example.com" />
              </div>
              {(needsId || !coach.dob) && <p className="mt-4 text-sm text-adm-soft">เลขบัตรและวันเกิดกรอกได้ครั้งเดียว ตรวจให้ถูกต้องก่อนบันทึก</p>}
            </Panel>

            <Panel id="address" className="scroll-mt-24" title="ที่อยู่ปัจจุบัน">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <AddressLineFields c={coach} mark />
                <ThaiAddressFields
                  provinces={provinces}
                  initialProvinceCode={coach.provinceCode ?? ""}
                  initialDistrictCode={coach.districtCode ?? ""}
                  initialSubdistrictCode={coach.subdistrictCode ?? ""}
                  initialDistricts={initialDistricts}
                  initialSubdistricts={initialSubdistricts}
                  legacyResidence={coach.residence}
                  mark
                />
              </div>
            </Panel>

            <Panel id="education" className="scroll-mt-24" title="การศึกษาและงาน">
              <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <WorkFields c={coach} mark />
              </div>
              <EnglishFields c={coach} mark />
            </Panel>

            <Panel id="health" className="scroll-mt-24" title="สุขภาพและผู้ติดต่อฉุกเฉิน" description="เห็นเฉพาะคุณและเจ้าหน้าที่ศูนย์อบรม ใช้ดูแลความปลอดภัยระหว่างอบรม">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <HealthFields c={coach} mark />
              </div>
            </Panel>

            <button type="submit" className={`${btn.primary} w-full sm:w-auto`}>
              บันทึกข้อมูลส่วนตัว
            </button>
          </ResultForm>

          <Panel id="identity" className="scroll-mt-24" title="ข้อมูลยืนยันตัวตน" description="ใช้ออกใบอนุญาต ถ้าไม่ถูกต้อง กรุณาติดต่อเจ้าหน้าที่เพื่อแก้ไข">
            <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {[
                { label: "ชื่อ-นามสกุล (ไทย)", value: `${coach.nameTh} ${coach.surnameTh}` },
                { label: "AFC ID", value: coach.afcId ?? "ยังไม่มี" },
                { label: "เลขบัตรประชาชน", value: maskId(coach.idNumber) },
                { label: "หนังสือเดินทาง", value: maskId(coach.passportNumber) },
                { label: "วันเกิด", value: formatDate(coach.dob) },
              ].map((r) => (
                <div key={r.label}>
                  <dt className="text-sm text-adm-soft">{r.label}</dt>
                  <dd className="mt-0.5 break-all font-medium">{r.value}</dd>
                </div>
              ))}
            </dl>
          </Panel>

          <Panel id="work" className="scroll-mt-24" title="ประวัติการทำงาน" description="บันทึกโดยเจ้าหน้าที่ ถ้าต้องการเพิ่มหรือแก้ไข กรุณาแจ้งเจ้าหน้าที่">
            {coach.employments.length === 0 ? (
              <p className="text-[15px] text-adm-soft">ยังไม่มีประวัติการทำงาน</p>
            ) : (
              <ul className="divide-y divide-adm-line">
                {coach.employments.map((e) => (
                  <li key={e.id} className="py-3 first:pt-0 last:pb-0">
                    <p className="font-medium">{e.clubName}</p>
                    <p className="text-[15px] text-adm-soft">{[e.division, e.position].filter(Boolean).join(" · ") || "-"}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel id="security" className="scroll-mt-24" title="บัญชีและรหัสผ่าน">
            <p className="mb-6 text-[15px] text-adm-soft">
              เข้าสู่ระบบด้วย <b className="break-all font-semibold text-adm-ink">{user.email}</b>
              {user.lastLoginAt && <> · ล่าสุด {formatDate(user.lastLoginAt)}</>}
            </p>
            <ChangePasswordForm action={changeMyPassword} />
          </Panel>

          <form action={logout}>
            <button type="submit" className={btn.ghostDanger}>
              <LogOut className="h-4 w-4" />
              ออกจากระบบ
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
