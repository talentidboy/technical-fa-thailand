import Link from "next/link";
import { ChevronRight, Newspaper, Shirt, UserPlus, type LucideIcon } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader, Panel } from "@/components/admin/ui";
import { MAX_HIGHLIGHTS } from "@/lib/fa-cms/docs";
import { CS_TEAMS } from "@/lib/changsuek";

export const metadata = { title: "หน้าแรก" };

const day = (d: Date) => d.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "2-digit" });

const TASKS: { href: string; title: string; desc: string; icon: LucideIcon }[] = [
  { href: "/fa-admin/news/new", title: "เขียนข่าว", desc: "ข่าวสมาคมฯ หรือข่าวทีมชาติ", icon: Newspaper },
  { href: "/fa-admin/teams", title: "เรียกตัวนักฟุตบอล", desc: "สร้างรอบใหม่ แล้วเพิ่มรายชื่อ", icon: Shirt },
  { href: "/fa-admin/players?new=1", title: "เพิ่มนักฟุตบอล", desc: "คนที่ยังไม่มีในฐานข้อมูล", icon: UserPlus },
];

// หน้าแรกของหลังบ้าน: งานที่ทำบ่อย · เรื่องเด่นที่ปักไว้ · ข่าวล่าสุด · รอบเรียกตัวล่าสุด
export default async function FaAdminHome() {
  const [highlights, latest, rounds] = await Promise.all([
    prisma.faNews.findMany({ where: { highlight: true, published: true }, orderBy: { publishedAt: "desc" }, select: { id: true, title: true } }),
    prisma.faNews.findMany({ orderBy: [{ publishedAt: "desc" }, { id: "desc" }], take: 5, select: { id: true, title: true, publishedAt: true, published: true } }),
    prisma.ntCallup.findMany({ orderBy: [{ startsOn: "desc" }, { id: "desc" }], take: 5, select: { id: true, team: true, title: true, period: true, _count: { select: { players: true } } } }),
  ]);
  const short = (slug: string) => CS_TEAMS.find((t) => t.slug === slug)?.short ?? slug;

  return (
    <>
      <PageHeader title="ระบบจัดการเว็บ FA Thailand" description="บันทึกแล้วหน้าเว็บเปลี่ยนทันที" />

      <div className="grid gap-3 sm:grid-cols-3">
        {TASKS.map((t) => (
          <Link key={t.href} href={t.href} className="group flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-[#04223a]">
            <span className="flex h-11 w-11 flex-none items-center justify-center rounded-lg bg-[#04223a] text-white">
              <t.icon className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block font-semibold text-slate-900">{t.title}</span>
              <span className="block text-sm text-slate-500">{t.desc}</span>
            </span>
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Panel title="ข่าวล่าสุด" actions={<Link href="/fa-admin/news" className="text-sm font-medium text-[#0a4a75] hover:underline">ข่าวทั้งหมด</Link>} flush>
          <ul className="divide-y divide-slate-100">
            {latest.map((n) => (
              <li key={n.id}>
                <Link href={`/fa-admin/news/${n.id}`} className="flex items-center gap-3 px-6 py-3 hover:bg-slate-50">
                  <span className={`min-w-0 flex-1 truncate text-sm ${n.published ? "text-slate-800" : "text-slate-400"}`}>{n.title}</span>
                  <span className="flex-none text-xs text-slate-400">{n.published ? day(n.publishedAt) : "ซ่อนอยู่"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="เรื่องเด่นบนหน้าแรก" description={`ปักได้ ${MAX_HIGHLIGHTS} ข่าว — ปักไม่ครบ ช่องที่เหลือสุ่มจากข่าวที่มีภาพ`} actions={<Link href="/fa-admin/news?f=highlight" className="text-sm font-medium text-[#0a4a75] hover:underline">จัดการ</Link>}>
          <ol className="space-y-2.5 text-sm">
            {Array.from({ length: MAX_HIGHLIGHTS }, (_, i) => highlights[i]).map((n, i) => (
              <li key={i} className="flex gap-3">
                <span className="w-4 flex-none text-slate-400">{i + 1}</span>
                {n ? (
                  <Link href={`/fa-admin/news/${n.id}`} className="line-clamp-2 text-slate-800 hover:underline">
                    {n.title}
                  </Link>
                ) : (
                  <span className="text-slate-400">สุ่มจากข่าวอื่น</span>
                )}
              </li>
            ))}
          </ol>
        </Panel>
      </div>

      <Panel className="mt-6" title="รอบเรียกตัวล่าสุด" actions={<Link href="/fa-admin/teams" className="text-sm font-medium text-[#0a4a75] hover:underline">ทุกทีม</Link>} flush>
        {rounds.length === 0 ? (
          <p className="px-6 py-5 text-sm text-slate-500">ยังไม่มีรอบเรียกตัว</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {rounds.map((r) => (
              <li key={r.id}>
                <Link href={`/fa-admin/teams/${r.team}/callups/${r.id}`} className="group flex items-center gap-4 px-6 py-3 hover:bg-slate-50">
                  <span className="w-24 flex-none text-sm font-semibold text-slate-900">{short(r.team)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-slate-800">{r.title}</span>
                    <span className="block text-xs text-slate-500">
                      {r.period} · {r._count.players} คน
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 flex-none text-slate-300 group-hover:text-slate-600" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
