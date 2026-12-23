import { LOCKED_MESSAGE } from "@/lib/auth/login-guard";
import Link from "next/link";
import { applyPath } from "@/lib/route-id";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { coachLogin } from "./actions";
import { coachCentreBg } from "@/lib/section-images";
import { CoachHeader } from "@/components/coach/CoachHeader";
import { btn } from "@/components/admin/ui";
import { authInputClass } from "@/components/academy/AcademyShell";
import { ForgotPassword, LoginSubmit, PasswordInput } from "@/components/academy/AuthFields";
import { AlertCircle, User } from "lucide-react";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "เข้าสู่ระบบผู้ฝึกสอน", description: "เข้าสู่ระบบศูนย์อบรมผู้ฝึกสอน ดูใบอนุญาต ประวัติการอบรม และสมัครหลักสูตร", path: "/coach-center/login" });

export default async function CoachLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: "1" | "disabled" | "locked"; next?: string }>;
}) {
  const [currentUser, { error, next: nextRaw }] = await Promise.all([getCurrentUser(), searchParams]);
  const next = applyPath(nextRaw);
  if (currentUser) {
    redirect(currentUser.role === "COACH" ? (next ?? "/me") : "/technical");
  }

  return (
    <div className="flex min-h-svh flex-col bg-white text-adm-ink">
      <CoachHeader />
      {/* ฟอร์มซ้าย · ภาพการอบรมสีเต็มขวา ไม่มีตัวหนังสือทับ (จอเล็กไม่แสดงภาพ ให้เห็นฟอร์มทันที) */}
      <div className="grid flex-1 lg:grid-cols-2">
        <main className="flex justify-center px-5 py-10 sm:py-14 lg:items-center">
          <div className="w-full max-w-sm">
            <h1 className="normal-case text-3xl font-semibold sm:text-4xl">เข้าสู่ระบบผู้ฝึกสอน</h1>
            <p className="mt-2 text-[15px] text-adm-soft">ใช้อีเมลหรือ Username ของบัญชีผู้ฝึกสอน</p>

          {error && (
            <p role="alert" className="mt-6 flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-[15px] text-red-700 ring-1 ring-red-100">
              <AlertCircle className="mt-0.5 h-4 w-4 flex-none" />
              <span>
                {error === "locked"
                  ? LOCKED_MESSAGE
                  : error === "disabled"
                    ? "บัญชีนี้ถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ"
                    : "อีเมล/Username หรือรหัสผ่านไม่ถูกต้อง"}
              </span>
            </p>
          )}

          <form action={coachLogin} className="mt-8 space-y-5">
            {next && <input type="hidden" name="next" value={next} />}
            <label className="block">
              <span className="text-[15px] font-medium text-adm-ink">อีเมล / Username</span>
              <span className="relative mt-1.5 block">
                <User className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-adm-faint" />
                <input name="email" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} required autoFocus className={authInputClass} />
              </span>
            </label>
            <label className="block">
              <span className="text-[15px] font-medium text-adm-ink">รหัสผ่าน</span>
              <span className="mt-1.5 block">
                <PasswordInput name="password" autoComplete="current-password" />
              </span>
            </label>
            <LoginSubmit tone="bg-adm-blue hover:bg-adm-blue-dark" />
          </form>
          <ForgotPassword who="coach" />

          <div className="mt-8 border-t border-adm-line pt-6">
            <p className="text-[15px] text-adm-soft">ยังไม่มีบัญชี</p>
            <Link href="/register" className={`${btn.secondary} mt-3 w-full`}>
              สมัครบัญชีผู้ฝึกสอน
            </Link>
          </div>
          </div>
        </main>
        <div className="relative hidden lg:block">
          <Image src={coachCentreBg} alt="วิทยากรอธิบายแผนการฝึกให้ผู้เข้าอบรมหลักสูตรผู้ฝึกสอนในสนามฝึก" fill priority placeholder="blur" sizes="50vw" className="object-cover" />
        </div>
      </div>
    </div>
  );
}
