import { requireFaUser } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, ExternalLink } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Chip, EmptyBox, PageHeader, Tabs, btn, cardCls } from "@/components/fa-admin/ui";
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
  await requireFaUser();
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
            <ExternalLink className="h-4.5 w-4.5" />
            ดูบนเว็บ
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
              <EmptyBox title="ยังไม่มีรอบเรียกตัว">กด “สร้างรอบเรียกตัวใหม่” เพื่อเริ่มรอบแรก</EmptyBox>
            ) : (
              <ol className={`overflow-hidden py-2 ${cardCls}`}>
                {rounds.map((r, i) => (
                  <li key={r.id}>
                    <Link href={`/fa-admin/teams/${slug}/callups/${r.id}`} className="flex min-h-18 items-center gap-4 px-5 py-3 transition-colors hover:bg-adm-bg sm:px-6">
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                          <span className="line-clamp-2 text-base font-medium leading-snug">{r.title}</span>
                          {i === 0 && <Chip tone="good">ชุดปัจจุบันบนเว็บ</Chip>}
                        </span>
                        <span className="mt-0.5 block truncate text-sm text-adm-soft">
                          {r.period}
                          {r.venue ? ` · ${r.venue}` : ""}
                        </span>
                      </span>
                      <span className="flex-none text-[15px] tabular-nums text-adm-soft">{r._count.players} คน</span>
                      <ChevronRight className="h-5 w-5 flex-none text-adm-faint" />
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
      <p className="mb-4 max-w-3xl text-[15px] text-adm-soft">{TEAM_PARTS[part].desc}</p>
      <DocEditor key={`${key}-${saved?.at.toISOString() ?? "default"}`} docKey={key} fields={fields} initial={data ?? {}} saved={!!saved} />
    </>
  );
}
