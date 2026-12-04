import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ResultForm } from "@/components/ui/ResultForm";
import { savePlayer } from "@/app/talent-id/manage/actions";
import { Dossier } from "@/components/talent-id/Dossier";
import { PlayerFields } from "@/components/talent-id/PlayerForm";
import { T } from "@/components/talent-id/TidUi";

// แฟ้มนักกีฬาฝั่งเจ้าหน้าที่: ข้อมูลทั้งหมด + ผลประเมินของสเกาต์ทุกครั้ง (ข้อมูลภายใน) + แก้ไขข้อมูล
export default async function StaffDossier({ params }: { params: Promise<{ code: string }> }) {
  const code = decodeURIComponent((await params).code).toUpperCase();
  const p = await prisma.talentPlayer.findUnique({
    where: { code },
    include: {
      user: { select: { email: true } },
      entries: {
        include: { event: true, evaluations: { include: { scout: { select: { email: true } } } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!p) notFound();
  return (
    <>
      <Link href="/talent-id/manage/players" className="mb-4 inline-flex items-center gap-1.5 text-sm text-[#5b6470] hover:text-[#1f2328]">
        <ArrowLeft className="h-4 w-4" /> ฐานข้อมูลนักกีฬา
      </Link>
      <Dossier p={p} entries={p.entries} staff />
      <details className={`${T.card} mt-4 p-5`}>
        <summary className="cursor-pointer font-bold">แก้ไขข้อมูลนักกีฬา</summary>
        <p className={`mt-1 text-xs ${T.muted}`}>
          {p.user ? `บัญชีนักกีฬา: ${p.user.email}` : "ยังไม่มีบัญชีนักกีฬา (เพิ่มโดยเจ้าหน้าที่)"} · ผู้ปกครอง: {p.guardianName ?? "—"} {p.guardianPhone ?? ""}
        </p>
        <ResultForm action={savePlayer} className="mt-4 space-y-5">
          <input type="hidden" name="id" value={p.id} />
          <PlayerFields p={p} staff />
          <button className={T.btn}>บันทึก</button>
        </ResultForm>
      </details>
    </>
  );
}
