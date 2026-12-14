import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requirePlayer } from "@/lib/talent-id/data";
import { updateMyProfile } from "@/app/talent-id/account-actions";
import { ResultForm } from "@/components/ui/ResultForm";
import { PlayerFields } from "@/components/talent-id/PlayerForm";
import { Card, Empty, PageHead, T } from "@/components/talent-id/TidUi";
import { formatNationalId } from "@/lib/talent-id/constants";

export const metadata = { title: "แก้ไขข้อมูลส่วนตัว — Talent ID" };

// นักกีฬาแก้ข้อมูลของตัวเอง (เพศแก้ไม่ได้ — ติดต่อสมาคมฯ ถ้ากรอกผิด)
export default async function EditMe() {
  const { user, player } = await requirePlayer();
  if (!player) return <Empty>ไม่พบโปรไฟล์นักกีฬาของบัญชี {user.email} — ติดต่อสมาคมฯ</Empty>;
  return (
    <>
      <Link href="/talent-id/me/profile" className="mb-3 inline-flex min-h-10 items-center gap-1.5 text-sm text-tid-muted hover:text-tid-text">
        <ArrowLeft className="h-4 w-4" /> โปรไฟล์ของฉัน
      </Link>
      <PageHead title="แก้ไขข้อมูลส่วนตัว" desc="ข้อมูลที่เป็นปัจจุบันช่วยให้ลงทะเบียนวันงานเร็วขึ้น · เพศแก้ไม่ได้ (ติดต่อสมาคมฯ ถ้ากรอกผิด)" />
      <Card className="max-w-3xl">
        <p className="mb-5 rounded-lg border border-tid-line bg-tid-raised px-4 py-3 text-sm text-tid-text-2">
          {/^\d{13}$/.test(user.email) ? (
            <>
              เข้าสู่ระบบด้วยเลขบัตรประชาชน <b className="text-tid-text">{formatNationalId(user.email)}</b> · รหัสผ่านคือวันเกิด (ววดดปปปป ค.ศ.) — ถ้าแก้วันเกิด รหัสผ่านจะเปลี่ยนตาม · เลขบัตรผิด ติดต่อสมาคมฯ
            </>
          ) : (
            <>เข้าสู่ระบบด้วยอีเมล {user.email}</>
          )}
        </p>
        <ResultForm action={updateMyProfile} className="space-y-5">
          <PlayerFields p={player} gender="fixed" requireGuardian />
          <button className={T.btn}>บันทึก</button>
        </ResultForm>
      </Card>
    </>
  );
}
