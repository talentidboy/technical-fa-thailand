import Link from "next/link";
import { ChevronRight, Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/admin/ui";
import { CS_TEAMS } from "@/lib/changsuek";

export const metadata = { title: "ทีมชาติและการเรียกตัว" };

const GROUPS = ["ฟุตบอลชาย", "ฟุตบอลหญิง", "ฟุตซอล", "ฟุตบอลชายหาด"];

// เลือกทีม — แต่ละแถวบอกรอบเรียกตัวล่าสุด (= รายชื่อชุดปัจจุบันบนหน้าเว็บ) · ปุ่มลัด "รอบใหม่"
export default async function FaTeamsPage() {
  const rounds = await prisma.ntCallup.findMany({
    orderBy: [{ startsOn: "desc" }, { id: "desc" }],
    select: { team: true, title: true, period: true, _count: { select: { players: true } } },
  });
  const latest = (slug: string) => rounds.find((r) => r.team === slug);
  const total = (slug: string) => rounds.filter((r) => r.team === slug).length;

  return (
    <>
      <PageHeader title="ทีมชาติและการเรียกตัว" description="เลือกทีมเพื่อสร้างรอบเรียกตัวและเพิ่มรายชื่อ — รอบล่าสุดของแต่ละทีมคือรายชื่อนักฟุตบอลชุดปัจจุบันบนหน้าเว็บ" />
      <div className="space-y-8">
        {GROUPS.map((g) => (
          <section key={g}>
            <h2 className="mb-2 text-sm font-semibold text-slate-500">{g}</h2>
            <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
              {CS_TEAMS.filter((t) => t.group === g).map((t) => {
                const r = latest(t.slug);
                return (
                  <li key={t.slug} className="flex items-center gap-2 pr-3">
                    <Link href={`/fa-admin/teams/${t.slug}`} className="group flex min-w-0 flex-1 items-center gap-4 px-5 py-4 transition-colors hover:bg-slate-50">
                      <span className="w-28 flex-none text-[15px] font-semibold text-slate-900 sm:w-36">{t.short}</span>
                      <span className="min-w-0 flex-1">
                        {r ? (
                          <>
                            <span className="block truncate text-sm text-slate-800">{r.title}</span>
                            <span className="block text-xs text-slate-500">
                              {r.period} · {r._count.players} คน · ทั้งหมด {total(t.slug)} รอบ
                            </span>
                          </>
                        ) : (
                          <span className="text-sm text-slate-400">ยังไม่มีรอบเรียกตัว</span>
                        )}
                      </span>
                      <ChevronRight className="h-4 w-4 flex-none text-slate-300 group-hover:text-slate-600" />
                    </Link>
                    <Link href={`/fa-admin/teams/${t.slug}?new=1`} className="hidden h-9 flex-none items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-[#04223a] ring-1 ring-slate-300 transition-colors hover:bg-slate-50 sm:inline-flex">
                      <Plus className="h-4 w-4" />
                      รอบใหม่
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
