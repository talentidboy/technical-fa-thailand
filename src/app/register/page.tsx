import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { registerCoach } from "./actions";
import { Field, SelectField } from "@/components/ui/FormField";
import { ThaiAddressFields } from "@/components/ui/ThaiAddressFields";
import { ThaiDateSelect, ThaiFileInput } from "@/components/ui/ThaiInputs";
import { GENDER_OPTIONS } from "@/lib/constants";
import { getCountryOptions, getFlagEmoji } from "@/lib/geo/countries";
import { getProvinceOptions } from "@/lib/geo/thai-address";
import { CoachHeader } from "@/components/coach/CoachHeader";
import { Notice } from "@/components/coach/CoachUi";
import { PageHeader, Panel, btn, inputCls } from "@/components/admin/ui";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "สมัครบัญชีผู้ฝึกสอน", description: "สมัครบัญชีผู้ฝึกสอนเพื่อดูใบอนุญาต ประวัติการอบรม และสมัครหลักสูตรอบรมผู้ฝึกสอน", path: "/register" });

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const currentUser = await getCurrentUser();
  if (currentUser) {
    redirect(currentUser.role === "COACH" ? "/me" : "/technical");
  }

  const { error } = await searchParams;

  const countryOptions = getCountryOptions().map((c) => ({
    value: c.code,
    label: `${getFlagEmoji(c.code) ?? ""} ${c.nameTh}`.trim(),
  }));
  const provinces = getProvinceOptions();

  return (
    <div className="min-h-svh bg-adm-bg text-adm-ink">
      <CoachHeader />
      <main className="mx-auto max-w-3xl px-4 pb-20 pt-10 sm:px-6">
        <PageHeader
          title="สมัครบัญชีผู้ฝึกสอน"
          description={
            <>
              มีบัญชีแล้ว{" "}
              <Link href="/coach-center/login" className={btn.link}>
                เข้าสู่ระบบ
              </Link>
            </>
          }
        />
        <form action={registerCoach} className="space-y-6">
          {error && <Notice tone="bad">{error}</Notice>}
            <Panel title="ข้อมูลยืนยันตัวตน" description="ยังไม่เคยอบรมก็สมัครบัญชีได้ ถ้าเคยอบรมแล้ว ให้กรอกเลขบัตร เบอร์โทร และวันเกิดตามที่เคยแจ้งไว้ ระบบจะดึงใบอนุญาตเดิมมาให้">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="ชื่อ (ไทย)" name="nameTh" required placeholder="สมชาย" />
                <Field label="นามสกุล (ไทย)" name="surnameTh" required placeholder="ใจดี" />
                <Field
                  label="เลขบัตรประชาชน"
                  name="idNumber"
                  required
                  inputMode="numeric"
                  maxLength={13}
                  placeholder="13 หลัก"
                />
                <Field label="เบอร์โทรศัพท์" name="telNo" type="tel" required placeholder="08x-xxx-xxxx" />
                <div className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium text-adm-ink">
                    วันเกิด<span className="text-red-500"> *</span>
                  </span>
                  <ThaiDateSelect name="dob" required selectClassName={`${inputCls} px-2.5!`} />
                </div>
              </div>
            </Panel>
            <Panel title="ข้อมูลส่วนตัวเพิ่มเติม" description="ชื่อภาษาอังกฤษและรูปถ่ายใช้พิมพ์บนใบประกาศและบัตร เพิ่มภายหลังได้">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 sm:col-span-2">
                  <span className="text-sm font-medium text-adm-ink">รูปถ่าย</span>
                  <ThaiFileInput name="photo" accept="image/jpeg,image/png,image/webp" />
                </label>
                <Field label="ชื่อ (อังกฤษ)" name="nameEn" placeholder="Somchai" />
                <Field label="นามสกุล (อังกฤษ)" name="familyNameEn" placeholder="Jaidee" />
                <SelectField label="เพศ" name="gender" options={GENDER_OPTIONS} />
                <SelectField label="สัญชาติ" name="nationalityCode" options={countryOptions} defaultValue="TH" />
              </div>
            </Panel>
            <Panel title="ที่อยู่ปัจจุบัน">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <ThaiAddressFields provinces={provinces} />
              </div>
            </Panel>
            <Panel title="บัญชีเข้าสู่ระบบ" description="ใช้อีเมลและรหัสผ่านนี้เข้าสู่ระบบครั้งต่อไป">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="อีเมล" name="email" type="email" required placeholder="coach@example.com" />
                <Field label="รหัสผ่าน (อย่างน้อย 8 ตัวอักษร)" name="password" type="password" required />
              </div>
            </Panel>
          <button type="submit" className={`${btn.primary} w-full sm:w-auto`}>
            สมัครบัญชี
          </button>
        </form>
      </main>
    </div>
  );
}
