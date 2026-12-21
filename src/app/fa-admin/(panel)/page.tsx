import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader, Panel, Stat, StatGrid, btn } from "@/components/admin/ui";
import { FA_DOCS, MAX_HIGHLIGHTS, type DocKey } from "@/lib/fa-cms/docs";
import { CS_TEAMS } from "@/lib/changsuek";
import { NT_NAME } from "@/lib/nt-labels";

export const metadata = { title: "ภาพรวม" };

const when = (d: Date) => d.toLocaleString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "2-digit", hour: "2-digit", minute: "2-digit" });

// หน้าแรกของหลังบ้านเว็บ FA Thailand: ตัวเลขข่าว · เรื่องเด่นที่ปักไว้ · ทุกหัวข้อที่แก้ได้ (แก้ล่าสุดเมื่อไร) · การแก้ไขล่าสุด
export default async function FaAdminHome() {
  const [total, published, highlights, hero, rows, recent] = await Promise.all([
    prisma.faNews.count(),
    prisma.faNews.count({ where: { published: true } }),
    prisma.faNews.findMany({ where: { highlight: true, published: true }, orderBy: { publishedAt: "desc" }, select: { id: true, title: true } }),
    prisma.faNews.count({ where: { heroSlide: true, published: true } }),
    prisma.faContent.findMany({ select: { key: true, updatedAt: true, updatedBy: true } }),
    prisma.auditLog.findMany({ where: { action: { startsWith: "FA_" } }, orderBy: { createdAt: "desc" }, take: 8, select: { id: true, actorEmail: true, summary: true, createdAt: true } }),
  ]);
  const savedAt = (key: string) => rows.find((r) => r.key === key);
  const teamEdits = rows.filter((r) => r.key.startsWith("team:")).length;

  const sections: { href: string; title: string; desc: string; key?: string; note?: string }[] = [
    ...(["menu", "quicklinks"] as DocKey[]).map((k) => ({ href: `/fa-admin/content/${k}`, title: FA_DOCS[k].title, desc: FA_DOCS[k].desc, key: k })),
    { href: "/fa-admin/teams", title: `${NT_NAME} ทุกชุด`, desc: "รายชื่อนักฟุตบอล ทีมงาน โปรแกรม-ผล และประวัติการเรียกตัว", note: teamEdits ? `แก้แล้ว ${teamEdits} จาก ${CS_TEAMS.length} ทีม` : "ยังใช้ข้อมูลเดิมทุกทีม" },
    ...(["coaches", "board", "documents", "sponsors", "contact"] as DocKey[]).map((k) => ({ href: `/fa-admin/content/${k}`, title: FA_DOCS[k].title, desc: FA_DOCS[k].desc, key: k })),
  ];

  return (
    <>
      <PageHeader
        title="ระบบจัดการเว็บ FA Thailand"
        description="ข่าว แถบเมนู ฟุตบอลทีมชาติไทย และข้อมูลของสมาคมฯ — บันทึกแล้วหน้าเว็บเปลี่ยนทันที"
        actions={
          <Link href="/fa-admin/news/new" className={btn.primary}>
            <Plus className="h-4 w-4" />
            เขียนข่าว
          </Link>
        }
      />

      <StatGrid cols={4}>
        <Stat label="ข่าวทั้งหมด" value={total} href="/fa-admin/news" />
        <Stat label="เผยแพร่อยู่" value={published} hint={total - published ? `ซ่อน ${total - published}` : undefined} href="/fa-admin/news" />
        <Stat label="เรื่องเด่นที่ปักไว้" value={`${highlights.length}/${MAX_HIGHLIGHTS}`} hint={highlights.length < MAX_HIGHLIGHTS ? "ช่องที่เหลือสุ่มจากข่าวอื่น" : undefined} href="/fa-admin/news?f=highlight" />
        <Stat label="สไลด์หน้าแรก" value={hero} hint={hero ? undefined : "ใช้ข่าวล่าสุด 5 ข่าว"} href="/fa-admin/news?f=hero" />
      </StatGrid>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Panel title="หัวข้อที่แก้ได้" flush>
          <ul className="divide-y divide-slate-100">
            {sections.map((s) => {
              const saved = s.key ? savedAt(s.key) : null;
              return (
                <li key={s.href}>
                  <Link href={s.href} className="group flex items-center gap-4 px-6 py-4 transition-colors hover:bg-slate-50">
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-slate-900">{s.title}</span>
                      <span className="mt-0.5 block truncate text-xs text-slate-500">{s.desc}</span>
                    </span>
                    <span className="hidden flex-none text-right text-xs text-slate-400 sm:block">{s.note ?? (saved ? `แก้ล่าสุด ${when(saved.updatedAt)}` : "ข้อมูลเดิม")}</span>
                    <ArrowRight className="h-4 w-4 flex-none text-slate-300 transition-colors group-hover:text-slate-600" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </Panel>

        <div className="space-y-8">
          <Panel title="เรื่องเด่นของสมาคมฯ" description="หน้าแรก + หน้าไฮไลต์ · สูงสุด 3 ข่าว">
            {highlights.length === 0 ? (
              <p className="text-sm text-slate-500">ยังไม่ได้ปัก — หน้าเว็บสุ่ม 3 ข่าวที่มีภาพ</p>
            ) : (
              <ol className="space-y-2 text-sm">
                {highlights.map((n, i) => (
                  <li key={n.id} className="flex gap-2">
                    <span className="w-4 flex-none text-slate-400">{i + 1}</span>
                    <Link href={`/fa-admin/news/${n.id}`} className="line-clamp-2 text-slate-800 hover:underline">
                      {n.title}
                    </Link>
                  </li>
                ))}
                {highlights.length < MAX_HIGHLIGHTS && <li className="pl-6 text-xs text-slate-500">อีก {MAX_HIGHLIGHTS - highlights.length} ช่องสุ่มจากข่าวอื่น</li>}
              </ol>
            )}
          </Panel>

          <Panel title="แก้ไขล่าสุด">
            {recent.length === 0 ? (
              <p className="text-sm text-slate-500">ยังไม่มีการแก้ไข</p>
            ) : (
              <ul className="space-y-3 text-sm">
                {recent.map((a) => (
                  <li key={a.id}>
                    <p className="line-clamp-2 text-slate-800">{a.summary}</p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {a.actorEmail} · {when(a.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
