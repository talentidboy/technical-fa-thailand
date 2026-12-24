import { requireArea } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ResultForm } from "@/components/ui/ResultForm";
import { resetPlayerPassword, savePlayer } from "@/app/talent-id/manage/actions";
import { Dossier } from "@/components/talent-id/Dossier";
import { PlayerFields } from "@/components/talent-id/PlayerForm";
import { DeletePlayerButton } from "@/components/talent-id/PlayerMerge";
import { T } from "@/components/talent-id/TidUi";
import { formatNationalId } from "@/lib/talent-id/constants";

// แฟ้มนักกีฬาฝั่งเจ้าหน้าที่ : ข้อมูลทั้งหมด + ใบประเมินของสเกาต์ทุกครั้ง (ข้อมูลลับ) + แก้ไขข้อมูล
export default async function StaffDossier({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ edit?: string }> }) {
  await requireArea("talent");
  const code = decodeURIComponent((await params).code).toUpperCase();
  const edit = (await searchParams).edit === "1";
  const p = await prisma.talentPlayer.findUnique({
    where: { code },
    include: { user: { select: { email: true } }, entries: { include: { event: true, evaluations: { include: { scout: { select: { email: true, talentScout: { select: { name: true } } } } } } }, orderBy: { createdAt: "desc" } } },
  });
  if (!p) notFound();
  return (
    <>
      <Link href="/talent-id/manage/players" className="mb-3 inline-flex items-center gap-1.5 text-xs text-tid-muted hover:text-tid-gold-ink">
        <ArrowLeft className="h-4 w-4" /> ฐานข้อมูลนักกีฬา
      </Link>
      <Dossier p={p} entries={p.entries} mode="staff" editHref="?edit=1#edit" />
      <details id="edit" open={edit} className={`${T.card} mt-[14px] scroll-mt-24 p-5`}>
        <summary className="cursor-pointer text-[15px] font-bold">แก้ไขข้อมูลนักกีฬา</summary>
        <p className="mt-1 text-xs text-tid-muted">
          {p.user
            ? `เข้าสู่ระบบด้วย: ${/^\d{13}$/.test(p.user.email) ? `เลขบัตร ${formatNationalId(p.user.email)} · รหัสผ่านเริ่มต้น = วันเกิด` : `อีเมล ${p.user.email}`}`
            : "ยังไม่มีบัญชีเข้าสู่ระบบ — ใส่เลขบัตรประชาชนและวันเกิดแล้วบันทึก ระบบจะสร้างบัญชีให้"}{" "}
          · ผู้ปกครอง: {p.guardianName ?? "—"} {p.guardianPhone ?? ""}
        </p>
        {p.nationalId && p.dob && (
          <ResultForm action={resetPlayerPassword} className="mt-3">
            <input type="hidden" name="id" value={p.id} />
            <button className={`${T.btn2} min-h-9 px-3 text-xs`}>{p.user ? "ตั้งรหัสผ่านกลับเป็นวันเกิด (ลืมรหัส)" : "สร้างบัญชีเข้าสู่ระบบ"}</button>
          </ResultForm>
        )}
        <ResultForm action={savePlayer} className="mt-4 space-y-5">
          <input type="hidden" name="id" value={p.id} />
          <PlayerFields p={p} staff />
          <button className={T.btn}>บันทึก</button>
        </ResultForm>
        <div className="mt-6 border-t border-tid-line pt-4">
          <DeletePlayerButton id={p.id} code={p.code} name={`${p.firstName} ${p.lastName}`} login={!!p.user} events={p.entries.length} />
        </div>
      </details>
    </>
  );
}
