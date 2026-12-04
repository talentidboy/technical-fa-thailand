import { redirect } from "next/navigation";
import { getScoutUser } from "@/lib/talent-id/data";
import { scoutLogin } from "../actions";
import { Field, PageHead, T } from "@/components/talent-id/TidUi";

export const metadata = { title: "เข้าสู่ระบบสเกาต์ — Talent ID" };

const ERR: Record<string, string> = { "1": "อีเมลหรือรหัสผ่านไม่ถูกต้อง", locked: "ลองผิดหลายครั้ง กรุณารอสักครู่แล้วลองใหม่", disabled: "บัญชีนี้ถูกระงับ ติดต่อเจ้าหน้าที่" };

export default async function ScoutLogin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await getScoutUser()) redirect("/talent-id/scout");
  const { error } = await searchParams;
  return (
    <div className="mx-auto max-w-md py-8">
      <PageHead eyebrow="SCOUT LOGIN" title="เข้าสู่ระบบสเกาต์" desc="บัญชีสเกาต์สร้างโดยเจ้าหน้าที่ Talent ID" />
      <form action={scoutLogin} className={`${T.card} space-y-4 p-6`}>
        {error && <p className="rounded-lg bg-[#422629] px-3 py-2 text-sm text-[#ffaaaa]">{ERR[error] ?? "เข้าสู่ระบบไม่สำเร็จ"}</p>}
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
