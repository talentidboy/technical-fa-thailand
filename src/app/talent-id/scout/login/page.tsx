import { redirect } from "next/navigation";
import { getScoutUser } from "@/lib/talent-id/data";
import { scoutLogin } from "../actions";
import { Field, T, tf } from "@/components/talent-id/TidUi";

export const metadata = { title: "เข้าสู่ระบบสเกาต์ — Talent ID" };

const ERR: Record<string, string> = { "1": "อีเมลหรือรหัสผ่านไม่ถูกต้อง", locked: "ลองผิดหลายครั้ง กรุณารอสักครู่แล้วลองใหม่", disabled: "บัญชีนี้ถูกระงับ ติดต่อเจ้าหน้าที่" };

export default async function ScoutLogin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await getScoutUser()) redirect("/talent-id/scout");
  const { error } = await searchParams;
  return (
    <div className="mx-auto max-w-md py-8">
      <p className={`${tf} text-xs font-bold tracking-[0.25em] text-[#8a6200]`}>SCOUT LOGIN</p>
      <h1 className={`${tf} mt-2 text-3xl font-bold`}>เข้าสู่ระบบสเกาต์</h1>
      <p className={`mt-1 text-sm ${T.muted}`}>บัญชีสเกาต์สร้างโดยเจ้าหน้าที่ Talent ID</p>
      <form action={scoutLogin} className={`${T.card} mt-6 space-y-4 p-6`}>
        {error && <p className="rounded-lg bg-[#fdecec] px-3 py-2 text-sm text-[#b42318]">{ERR[error] ?? "เข้าสู่ระบบไม่สำเร็จ"}</p>}
        <Field label="อีเมล">
          <input name="email" type="email" required autoComplete="email" className={T.input} />
        </Field>
        <Field label="รหัสผ่าน">
          <input name="password" type="password" required autoComplete="current-password" className={T.input} />
        </Field>
        <button className={`${T.btn} min-h-12 w-full`}>เข้าสู่ระบบ</button>
      </form>
    </div>
  );
}
