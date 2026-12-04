import Link from "next/link";
import { redirect } from "next/navigation";
import { getPlayerUser } from "@/lib/talent-id/data";
import { playerLogin } from "@/app/talent-id/account-actions";
import { Field, T, tf } from "@/components/talent-id/TidUi";

export const metadata = { title: "เข้าสู่ระบบนักกีฬา — Talent ID" };

const ERR: Record<string, string> = { "1": "อีเมลหรือรหัสผ่านไม่ถูกต้อง", locked: "ลองผิดหลายครั้ง กรุณารอสักครู่แล้วลองใหม่", disabled: "บัญชีนี้ถูกระงับ ติดต่อสมาคมฯ" };

// เข้าสู่ระบบบัญชีนักกีฬา (แยกจากบัญชีโค้ช/อคาเดมี/เจ้าหน้าที่)
export default async function PlayerLogin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await getPlayerUser()) redirect("/talent-id/me");
  const { error } = await searchParams;
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className={`${tf} text-3xl font-bold`}>เข้าสู่ระบบนักกีฬา</h1>
      <p className={`mt-1 text-sm ${T.muted}`}>ดูสิทธิ์ คำเชิญ ทีม เบอร์ และ QR ประจำตัวของคุณ</p>
      <form action={playerLogin} className={`${T.card} mt-6 space-y-4 p-6`}>
        {error && <p className="rounded-lg bg-[#fdecec] px-3 py-2 text-sm text-[#b42318]">{ERR[error] ?? "เข้าสู่ระบบไม่สำเร็จ"}</p>}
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
        <Link href="/talent-id/register" className="font-semibold text-[#8a6200] hover:underline">
          สมัครบัญชีนักกีฬา
        </Link>
      </p>
    </div>
  );
}
