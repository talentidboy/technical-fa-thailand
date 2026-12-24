import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireArea } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { fullName, type Gender } from "@/lib/talent-id/constants";
import { analyzePhysical, latestValues } from "@/lib/talent-id/physical";
import { PhysicalForm } from "@/components/talent-id/PhysicalForm";
import { TestHistory } from "@/components/talent-id/TestShared";
import { PageHead, T } from "@/components/talent-id/TidUi";

export const metadata = { title: "กรอกผลทดสอบร่างกาย — Talent ID" };

// เจ้าหน้าที่: ผลทดสอบทุกครั้งของนักกีฬา 1 คน + กรอกผลครั้งใหม่ให้
export default async function StaffPhysical({ params }: { params: Promise<{ code: string }> }) {
  await requireArea("talent");
  const code = decodeURIComponent((await params).code).toUpperCase();
  const p = await prisma.talentPlayer.findUnique({ where: { code }, include: { physicalTests: { orderBy: { createdAt: "desc" } } } });
  if (!p) notFound();
  const gender = p.gender as Gender;
  const base = `/talent-id/manage/physical/${p.code}`;
  return (
    <>
      <Link href="/talent-id/manage/physical" className="mb-3 inline-flex min-h-11 items-center gap-1.5 text-sm text-tid-muted hover:text-tid-gold-ink">
        <ArrowLeft className="h-4 w-4" /> สมรรถภาพร่างกาย
      </Link>
      <PageHead
        title={fullName(p)}
        desc={`${p.code} · กรอกผลทดสอบร่างกายครั้งใหม่`}
        action={
          <Link href={`/talent-id/manage/players/${p.code}`} className={T.btn2}>
            เปิดโปรไฟล์
          </Link>
        }
      />
      <PhysicalForm gender={gender} weight={p.weightKg} height={p.heightCm} prev={latestValues(p.physicalTests)} playerId={p.id} done={base} />
      <TestHistory
        rows={p.physicalTests.map((r) => {
          const a = analyzePhysical(r, gender);
          return { id: r.id, href: `${base}/${r.id}`, at: r.createdAt, note: `${a.done} รายการ · BMI ${a.bmi.toFixed(2)} · ${r.recordedBy ?? "นักกีฬากรอกเอง"}`, score: `ค่าพลัง ${a.score ?? "–"}`, remove: "physical" };
        })}
      />
    </>
  );
}
