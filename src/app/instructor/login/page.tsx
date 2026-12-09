import { redirect } from "next/navigation";
import { getInstructorUser, getSessionUser } from "@/lib/auth";
import { LOCKED_MESSAGE } from "@/lib/auth/login-guard";
import { authInputClass } from "@/components/academy/AcademyShell";
import { LoginSubmit, PasswordInput } from "@/components/academy/AuthFields";
import { instructorLogin, instructorLogout } from "../actions";
import { AlertCircle, Mail } from "lucide-react";

export const metadata = { title: "เข้าสู่ระบบวิทยากร | ศูนย์อบรมผู้ฝึกสอน", robots: { index: false, follow: false } };

const ERR: Record<string, string> = {
  "1": "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
  locked: LOCKED_MESSAGE,
  disabled: "บัญชีนี้ถูกระงับการใช้งาน กรุณาติดต่อเจ้าหน้าที่ศูนย์อบรมผู้ฝึกสอน",
};

export default async function InstructorLoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await getInstructorUser()) redirect("/instructor");
  const session = await getSessionUser();
  // ล็อกอินแล้วแต่วิทยากรถูกพักงาน → บอกเหตุผล ไม่วนกลับหน้าเข้าสู่ระบบเงียบๆ
  const paused = session?.role === "INSTRUCTOR";
  const { error } = await searchParams;

  return (
    <div className="mx-auto max-w-sm py-6 sm:py-12">
      <h1 className="normal-case text-3xl font-semibold text-[#04223a]">เข้าสู่ระบบวิทยากร</h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-500">บัญชีวิทยากรสร้างโดยเจ้าหน้าที่ศูนย์อบรมผู้ฝึกสอน — ลงชื่อรุ่นอบรมที่สนใจสอน และดูงานสอนของท่าน</p>

      {paused ? (
        <div className="mt-8 space-y-4">
          <p role="alert" className="flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
            <AlertCircle className="mt-0.5 h-4 w-4 flex-none" />
            บัญชีวิทยากรนี้ถูกพักการใช้งานชั่วคราว กรุณาติดต่อเจ้าหน้าที่ศูนย์อบรมผู้ฝึกสอน
          </p>
          <form action={instructorLogout}>
            <button className="text-sm font-medium text-slate-600 underline underline-offset-4 hover:text-slate-900">ออกจากระบบ</button>
          </form>
        </div>
      ) : (
        <>
          {error && (
            <p role="alert" className="mt-6 flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">
              <AlertCircle className="mt-0.5 h-4 w-4 flex-none" />
              {ERR[error] ?? "เข้าสู่ระบบไม่สำเร็จ"}
            </p>
          )}
          <form action={instructorLogin} className="mt-8 space-y-5">
            <label className="block">
              <span className="text-sm font-semibold text-slate-700">อีเมล</span>
              <span className="relative mt-1.5 block">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
                <input name="email" type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} required autoFocus className={authInputClass} />
              </span>
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-slate-700">รหัสผ่าน</span>
              <span className="mt-1.5 block">
                <PasswordInput name="password" autoComplete="current-password" />
              </span>
            </label>
            <LoginSubmit tone="bg-[#04223a] hover:bg-[#0a3350]" />
          </form>
          <p className="mt-6 text-xs leading-relaxed text-slate-400">ลืมรหัสผ่าน: แจ้งเจ้าหน้าที่ศูนย์อบรมผู้ฝึกสอนเพื่อตั้งรหัสผ่านใหม่</p>
        </>
      )}
    </div>
  );
}
