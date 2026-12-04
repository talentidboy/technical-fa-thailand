import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requirePlayer } from "@/lib/talent-id/data";
import { updateMyProfile } from "@/app/talent-id/account-actions";
import { ResultForm } from "@/components/ui/ResultForm";
import { PlayerFields } from "@/components/talent-id/PlayerForm";
import { Card, Empty, PageHead, T } from "@/components/talent-id/TidUi";

export const metadata = { title: "แก้ไขข้อมูลส่วนตัว — Talent ID" };

// นักกีฬาแก้ข้อมูลของตัวเอง (เพศแก้ไม่ได้ — ติดต่อสมาคมฯ ถ้ากรอกผิด)
export default async function EditMe() {
  const { user, player } = await requirePlayer();
  if (!player) return <Empty>ไม่พบโปรไฟล์นักกีฬาของบัญชี {user.email} — ติดต่อสมาคมฯ</Empty>;
  return (
    <>
      <Link href="/talent-id/me/profile" className="mb-3 inline-flex items-center gap-1.5 text-xs text-[#9aa2a7] hover:text-[#f2c62e]">
        <ArrowLeft className="h-4 w-4" /> โปรไฟล์ของฉัน
      </Link>
      <PageHead eyebrow="EDIT PROFILE" title="แก้ไขข้อมูลส่วนตัว" desc="ข้อมูลที่เป็นปัจจุบันช่วยให้ลงทะเบียนวันงานเร็วขึ้น · เพศแก้ไม่ได้ (ติดต่อสมาคมฯ ถ้ากรอกผิด)" />
      <Card className="max-w-3xl">
        <ResultForm action={updateMyProfile} className="space-y-5">
          <PlayerFields p={player} gender="fixed" requireGuardian />
          <button className={T.btn}>บันทึก</button>
        </ResultForm>
      </Card>
    </>
  );
}
