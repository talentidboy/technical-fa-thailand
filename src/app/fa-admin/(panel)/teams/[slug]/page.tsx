import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader, Tabs, btn } from "@/components/admin/ui";
import { DocEditor } from "@/components/fa-admin/DocEditor";
import { NewCallup } from "@/components/fa-admin/nt/NewCallup";
import { TEAM_PARTS, docShape, isTeamPart, teamPartKey, type TeamPart } from "@/lib/fa-cms/docs";
import { baseTeam, teamPartDefault } from "@/lib/fa-cms/defaults";
import { faDocForEdit } from "@/lib/fa-cms/store";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const t = baseTeam((await params).slug);
  return { title: t ? t.short : "ไม่พบทีม" };
}

// หน้าทีม: การเรียกตัว (ค่าเริ่ม) · ทีมงาน · โปรแกรมแข่ง · ทำเนียบโค้ช (ชุดใหญ่ชายใช้ทำเนียบโค้ชชุดใหญ่ในเมนูซ้าย)
export default async function FaTeamPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ tab?: string; new?: string }> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const t = baseTeam(slug);
  if (!t) notFound();
  const parts: TeamPart[] = slug === "men" ? ["staff", "fixtures"] : ["staff", "fixtures", "coaches"];
  const tab = sp.tab && isTeamPart(sp.tab) && parts.includes(sp.tab) ? sp.tab : "callups";

  const rounds = await prisma.ntCallup.findMany({
    where: { team: slug },
    orderBy: [{ startsOn: "desc" }, { id: "desc" }],
    select: { id: true, title: true, period: true, venue: true, _count: { select: { players: true } } },
  });

  return (
    <>
      <PageHeader
        back={{ href: "/fa-admin/teams", label: "ทีมชาติทุกชุด" }}
        title={t.name}
        actions={
          <Link href={`/thailand-national-team/${slug}`} target="_blank" className={btn.secondary}>
            <ArrowUpRight className="h-4 w-4" />
            ดูหน้าทีมบนเว็บ
          </Link>
        }
      />
      <Tabs
        active={tab}
        tabs={[
          { key: "callups", href: `/fa-admin/teams/${slug}`, label: "การเรียกตัว", count: rounds.length },
          ...parts.map((p) => ({ key: p, href: `/fa-admin/teams/${slug}?tab=${p}`, label: TEAM_PARTS[p].title })),
        ]}
      />

      <div className="mt-6">
        {tab === "callups" ? (
          <div className="space-y-6">
            <NewCallup key={sp.new ?? "x"} team={slug} startOpen={sp.new === "1"} latest={rounds[0] ? { title: rounds[0].title, count: rounds[0]._count.players } : null} />
            {rounds.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-500">ยังไม่มีรอบเรียกตัว — กด “สร้างรอบเรียกตัวใหม่”</p>
            ) : (
              <ol className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
                {rounds.map((r, i) => (
                  <li key={r.id}>
                    <Link href={`/fa-admin/teams/${slug}/callups/${r.id}`} className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-slate-50">
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-semibold text-slate-900">{r.title}</span>
                          {i === 0 && <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700">ชุดปัจจุบัน</span>}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-slate-500">
                          {r.period}
                          {r.venue ? ` · ${r.venue}` : ""}
                        </span>
                      </span>
                      <span className="flex-none text-sm text-slate-600">{r._count.players} คน</span>
                      <ChevronRight className="h-4 w-4 flex-none text-slate-300 group-hover:text-slate-600" />
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </div>
        ) : (
          <TeamPartEditor slug={slug} part={tab} />
        )}
      </div>
    </>
  );
}

async function TeamPartEditor({ slug, part }: { slug: string; part: TeamPart }) {
  const key = teamPartKey(slug, part);
  const fields = docShape(TEAM_PARTS[part]);
  const { data, saved } = await faDocForEdit(key, fields, teamPartDefault(slug, part));
  return (
    <>
      <p className="mb-4 max-w-3xl text-sm text-slate-500">{TEAM_PARTS[part].desc}</p>
      <DocEditor key={`${key}-${saved?.at.toISOString() ?? "default"}`} docKey={key} fields={fields} initial={data ?? {}} saved={!!saved} />
    </>
  );
}
