import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireArea } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { Gender } from "@/lib/talent-id/constants";
import { latestValues } from "@/lib/talent-id/physical";
import { PhysicalReport } from "@/components/talent-id/PhysicalReport";
import { TestHeader } from "@/components/talent-id/TestShared";

export const metadata = { title: "สรุปผลทดสอบร่างกาย — Talent ID" };

export default async function StaffPhysicalResult({ params }: { params: Promise<{ code: string; id: string }> }) {
  await requireArea("talent");
  const { code, id } = await params;
  const p = await prisma.talentPlayer.findUnique({ where: { code: decodeURIComponent(code).toUpperCase() }, include: { physicalTests: { orderBy: { createdAt: "desc" } } } });
  const at = p?.physicalTests.findIndex((t) => String(t.id) === id) ?? -1;
  if (!p || at < 0) notFound();
  const row = p.physicalTests[at];
  return (
    <>
      <Link href={`/talent-id/manage/physical/${p.code}`} className="mb-3 inline-flex min-h-11 items-center gap-1.5 text-sm text-tid-muted hover:text-tid-gold-ink print:hidden">
        <ArrowLeft className="h-4 w-4" /> ผลทุกครั้งและกรอกผลใหม่
      </Link>
      <TestHeader p={p} title="สรุปผลทดสอบสมรรถภาพร่างกาย" at={row.createdAt} by={row.recordedBy ? `กรอกโดย ${row.recordedBy}` : "นักกีฬากรอกเอง"} />
      <PhysicalReport values={row} prev={latestValues(p.physicalTests.slice(at + 1))} gender={p.gender as Gender} still />
    </>
  );
}
