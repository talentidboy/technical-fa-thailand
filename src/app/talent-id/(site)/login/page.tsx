import Link from "next/link";
import { redirect } from "next/navigation";
import { getPlayerUser } from "@/lib/talent-id/data";
import { playerLogin } from "@/app/talent-id/account-actions";
import { Field, PageHead, T } from "@/components/talent-id/TidUi";

export const metadata = { title: "เข้าสู่ระบบนักกีฬา — Talent ID" };

const ERR: Record<string, string> = { "1": "เลขบัตรประชาชนหรือรหัสผ่านไม่ถูกต้อง", locked: "ลองผิดหลายครั้ง กรุณารอสักครู่แล้วลองใหม่", disabled: "บัญชีนี้ถูกระงับ ติดต่อสมาคมฯ" };

// เข้าสู่ระบบบัญชีนักกีฬา (แยกจากบัญชีโค้ช/อคาเดมี/เจ้าหน้าที่): เลขบัตรประชาชน + วันเกิด
export default async function PlayerLogin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await getPlayerUser()) redirect("/talent-id/me");
  const { error } = await searchParams;
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <PageHead title="เข้าสู่ระบบนักกีฬา" desc="ดูสิทธิ์ คำเชิญ ทีม เบอร์ และ QR ประจำตัวของคุณ" />
      <form action={playerLogin} className={`${T.card} space-y-4 p-6`}>
        {error && <p className="rounded-lg bg-tid-red-soft px-3 py-2 text-sm text-tid-red">{ERR[error] ?? "เข้าสู่ระบบไม่สำเร็จ"}</p>}
        <Field label="เลขบัตรประชาชน 13 หลัก">
          <input name="username" required inputMode="numeric" autoComplete="username" placeholder="1234567890123" className={T.input} />
        </Field>
        <Field label="รหัสผ่าน = วันเกิด">
          <input name="password" type="password" required inputMode="numeric" autoComplete="current-password" placeholder="วันเดือนปี ค.ศ. เช่น 06062010" className={T.input} />
        </Field>
        <p className="text-sm leading-relaxed text-tid-muted">
          รหัสผ่านคือวัน เดือน ปีเกิด (ค.ศ.) ติดกัน 8 หลัก — เช่น เกิด 6 มิถุนายน 2010 ใส่ <b className="text-tid-text">06062010</b>
        </p>
        <button className={`${T.btn} min-h-12 w-full text-base`}>เข้าสู่ระบบ</button>
      </form>
      <p className="mt-5 text-center text-sm text-tid-muted">
        ยังไม่มีบัญชี?{" "}
        <Link href="/talent-id/register" className="font-semibold text-tid-gold-ink hover:underline">
          สมัครบัญชีนักกีฬา
        </Link>
      </p>
    </div>
  );
}
