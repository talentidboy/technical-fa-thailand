import Link from "next/link";
import { redirect } from "next/navigation";
import { getPlayerUser } from "@/lib/talent-id/data";
import { registerPlayer } from "@/app/talent-id/account-actions";
import { ResultForm } from "@/components/ui/ResultForm";
import { PlayerFields } from "@/components/talent-id/PlayerForm";
import { Field, PageHead, T } from "@/components/talent-id/TidUi";

export const metadata = { title: "สมัครบัญชีนักกีฬา — Talent ID" };

// สมัครบัญชีนักกีฬา + ได้ Player ID ถาวร (ผู้ปกครองสมัครให้ได้ · ต้องมีความยินยอมของผู้ปกครอง)
export default async function RegisterPlayer() {
  if (await getPlayerUser()) redirect("/talent-id/me");
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <PageHead eyebrow="PLAYER REGISTRATION" title="สมัครบัญชีนักกีฬา" desc="สมัครครั้งเดียว ได้ Player ID ใช้สมัครทุกอีเวนต์และรับคำเชิญเข้าแคมป์ · ผู้ปกครองสมัครให้ได้" />
      <ResultForm action={registerPlayer} className={`${T.card} space-y-6 p-5 sm:p-6`}>
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-3 text-[15px] font-bold">บัญชีเข้าสู่ระบบ</legend>
          <Field label="อีเมล (ของนักกีฬาหรือผู้ปกครอง) *" className="sm:col-span-2">
            <input name="email" type="email" required autoComplete="email" className={T.input} />
          </Field>
          <Field label="รหัสผ่าน (อย่างน้อย 8 ตัว) *">
            <input name="password" type="password" required minLength={8} autoComplete="new-password" className={T.input} />
          </Field>
          <Field label="ยืนยันรหัสผ่าน *">
            <input name="password2" type="password" required minLength={8} autoComplete="new-password" className={T.input} />
          </Field>
        </fieldset>
        <fieldset>
          <legend className="mb-3 text-[15px] font-bold">ข้อมูลนักกีฬา</legend>
          <PlayerFields requireGuardian />
        </fieldset>
        <label className="flex items-start gap-3 rounded-[10px] border border-[#5d4c1e] bg-[#2b281d] p-4 text-sm text-[#e8dcae]">
          <input type="checkbox" name="consent" required className="mt-0.5 h-4 w-4 flex-none accent-[#f2c62e]" />
          <span>ข้าพเจ้า (ผู้ปกครอง หรือนักกีฬาที่บรรลุนิติภาวะ) ยินยอมให้สมาคมกีฬาฟุตบอลแห่งประเทศไทยฯ เก็บและใช้ข้อมูลข้างต้นเพื่อการคัดเลือกและพัฒนานักกีฬาเท่านั้น</span>
        </label>
        <button className={`${T.btn} min-h-12 w-full text-base`}>สมัครและรับ Player ID</button>
      </ResultForm>
      <p className="mt-5 text-center text-sm text-[#9aa2a7]">
        มีบัญชีแล้ว?{" "}
        <Link href="/talent-id/login" className="font-semibold text-[#f2c62e] hover:underline">
          เข้าสู่ระบบ
        </Link>
      </p>
    </div>
  );
}
