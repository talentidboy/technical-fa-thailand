import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Chip, PageHeader } from "@/components/admin/ui";
import { faTeams } from "@/lib/fa-cms/store";
import { teamKey } from "@/lib/fa-cms/docs";
import { NT_NAME } from "@/lib/nt-labels";

export const metadata = { title: "ทีมชาติทุกชุด" };

const GROUPS = ["ฟุตบอลชาย", "ฟุตบอลหญิง", "ฟุตซอล", "ฟุตบอลชายหาด"];

// เลือกทีมที่จะแก้ — ทีมชาติไทยทุกชุดตามกลุ่ม (ลำดับและที่อยู่หน้าทีมคงเดิม)
export default async function FaTeamsPage() {
  const [teams, rows] = await Promise.all([faTeams(), prisma.faContent.findMany({ where: { key: { startsWith: "team:" } }, select: { key: true, updatedAt: true } })]);
  const edited = (slug: string) => rows.find((r) => r.key === teamKey(slug));
  return (
    <>
      <PageHeader title={`${NT_NAME} ทุกชุด`} description="รายชื่อนักฟุตบอล ทีมงานผู้ฝึกสอน โปรแกรม-ผลการแข่งขัน และประวัติการเรียกตัวของแต่ละทีม" />
      <div className="space-y-8">
        {GROUPS.map((g) => {
          const list = teams.filter((t) => t.group === g);
          if (!list.length) return null;
          return (
            <section key={g}>
              <h2 className="mb-3 text-sm font-semibold text-slate-500">{g} ทีมชาติไทย</h2>
              <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
                {list.map((t) => {
                  const e = edited(t.slug);
                  return (
                    <li key={t.slug}>
                      <Link href={`/fa-admin/teams/${t.slug}`} className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-slate-50">
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-slate-900">{t.short}</span>
                          <span className="mt-0.5 block text-xs text-slate-500">
                            นักฟุตบอล {t.players.length} · ทีมงาน {t.staff.reduce((n, r) => n + r.people.length, 0)} · นัดแข่ง {t.fixtures.length}
                          </span>
                        </span>
                        {e ? <Chip tone="navy">แก้ล่าสุด {e.updatedAt.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short" })}</Chip> : <span className="text-xs text-slate-400">ข้อมูลเดิม</span>}
                        <ArrowRight className="h-4 w-4 flex-none text-slate-300 group-hover:text-slate-600" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
