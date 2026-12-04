import Link from "next/link";
import { redirect } from "next/navigation";
import { getPlayerUser } from "@/lib/talent-id/data";
import { playerLogin } from "@/app/talent-id/account-actions";
import { Field, T } from "@/components/talent-id/TidUi";
import { AuthShell } from "@/components/talent-id/AuthShell";

export const metadata = { title: "เข้าสู่ระบบนักกีฬา — Talent ID" };

const ERR: Record<string, string> = { "1": "อีเมลหรือรหัสผ่านไม่ถูกต้อง", locked: "ลองผิดหลายครั้ง กรุณารอสักครู่แล้วลองใหม่", disabled: "บัญชีนี้ถูกระงับ ติดต่อสมาคมฯ" };

// เข้าสู่ระบบบัญชีนักกีฬา (แยกจากบัญชีโค้ช/อคาเดมี/เจ้าหน้าที่)
export default async function PlayerLogin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await getPlayerUser()) redirect("/talent-id/me");
  const { error } = await searchParams;
  return (
    <AuthShell eyebrow="PLAYER LOGIN" title="เข้าสู่ระบบนักกีฬา" desc="ดูสิทธิ์ คำเชิญ ทีม เบอร์ และ QR ประจำตัวของคุณ">
      <form action={playerLogin} className={`${T.card} space-y-4 p-6 sm:p-7`}>
        {error && <p className="rounded-lg bg-[#422629] px-3 py-2 text-sm text-[#ffaaaa]">{ERR[error] ?? "เข้าสู่ระบบไม่สำเร็จ"}</p>}
        <Field label="อีเมล">
          <input name="email" type="email" required autoComplete="email" className={T.input} />
        </Field>
        <Field label="รหัสผ่าน">
          <input name="password" type="password" required autoComplete="current-password" className={T.input} />
        </Field>
        <button className={`${T.btn} min-h-12 w-full text-base`}>เข้าสู่ระบบ</button>
      </form>
      <p className={`mt-5 text-center text-sm ${T.muted}`}>
        ยังไม่มีบัญชี?{" "}
        <Link href="/talent-id/register" className="font-semibold text-[#f2c62e] hover:underline">
          สมัครบัญชีนักกีฬา
        </Link>
      </p>
    </AuthShell>
  );
}
