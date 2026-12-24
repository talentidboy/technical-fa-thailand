import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireArea } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { OVERALL, analyzeMental, validAnswers } from "@/lib/talent-id/mental";
import { MentalReport } from "@/components/talent-id/MentalReport";
import { TestHeader, TestHistory } from "@/components/talent-id/TestShared";

export const metadata = { title: "ผลแบบทดสอบความกดดัน — Talent ID" };

export default async function StaffMentalResult({ params }: { params: Promise<{ code: string; id: string }> }) {
  await requireArea("talent");
  const { code, id } = await params;
  const p = await prisma.talentPlayer.findUnique({ where: { code: decodeURIComponent(code).toUpperCase() }, include: { mentalTests: { orderBy: { createdAt: "desc" } } } });
  const row = p?.mentalTests.find((t) => String(t.id) === id);
  if (!p || !row || !validAnswers(row.answers)) notFound();
  return (
    <>
      <Link href="/talent-id/manage/mental" className="mb-3 inline-flex min-h-11 items-center gap-1.5 text-sm text-tid-muted hover:text-tid-gold-ink print:hidden">
        <ArrowLeft className="h-4 w-4" /> แบบทดสอบความกดดัน
      </Link>
      <TestHeader p={p} title="ผลแบบทดสอบความกดดัน" at={row.createdAt} />
      <MentalReport answers={row.answers} />
      <div className="print:hidden">
        <TestHistory
          title="ทุกครั้งที่ทำ"
          rows={p.mentalTests.flatMap((r) => {
            if (!validAnswers(r.answers)) return [];
            const a = analyzeMental(r.answers);
            return [{ id: r.id, href: `/talent-id/manage/mental/${p.code}/${r.id}`, at: r.createdAt, note: OVERALL[a.level].title, score: `เปอร์เซ็นไทล์ ${a.percentile}`, remove: r.id === row.id ? undefined : ("mental" as const) }];
          })}
        />
      </div>
    </>
  );
}
