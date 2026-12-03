import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requirePlayer } from "@/lib/talent-id/data";
import { updateMyProfile } from "@/app/talent-id/account-actions";
import { ResultForm } from "@/components/ui/ResultForm";
import { PlayerFields } from "@/components/talent-id/PlayerForm";
import { T, tf } from "@/components/talent-id/TidUi";

export const metadata = { title: "แก้ไขข้อมูล — Talent ID" };

// นักกีฬาแก้ข้อมูลของตัวเอง (เพศแก้ไม่ได้ — ใช้แยกฐานข้อมูลชาย/หญิง ติดต่อสมาคมฯ ถ้ากรอกผิด)
export default async function EditMe() {
  const { player } = await requirePlayer();
  if (!player) return null;
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link href="/talent-id/me" className="mb-4 inline-flex items-center gap-1.5 text-sm text-[#9aa2a7] hover:text-white">
        <ArrowLeft className="h-4 w-4" /> หน้าของฉัน
      </Link>
      <h1 className={`${tf} text-3xl font-bold`}>แก้ไขข้อมูลนักกีฬา</h1>
      <p className={`mt-1 text-sm ${T.muted}`}>{player.code} · ข้อมูลที่เป็นปัจจุบันช่วยให้การลงทะเบียนวันงานรวดเร็วขึ้น</p>
      <ResultForm action={updateMyProfile} className={`${T.card} mt-6 space-y-5 p-5 sm:p-6`}>
        <PlayerFields p={player} gender="fixed" requireGuardian />
        <button className={T.btn}>บันทึก</button>
      </ResultForm>
    </div>
  );
}
