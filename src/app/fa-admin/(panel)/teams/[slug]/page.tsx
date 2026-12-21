import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { PageHeader, btn } from "@/components/admin/ui";
import { DocEditor } from "@/components/fa-admin/DocEditor";
import { TEAM_FIELDS, teamKey } from "@/lib/fa-cms/docs";
import { baseTeam, teamDefault } from "@/lib/fa-cms/defaults";
import { faDocForEdit } from "@/lib/fa-cms/store";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  return { title: baseTeam((await params).slug)?.short ?? "ไม่พบทีม" };
}

// แก้ข้อมูลทีมชาติหนึ่งชุด — บันทึกทีเดียวทั้งทีม · คืนค่าเริ่มต้น = กลับไปใช้ข้อมูลเดิมของทีมนี้
export default async function FaTeamEdit({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const t = baseTeam(slug);
  if (!t) notFound();
  const { data, saved } = await faDocForEdit(teamKey(slug), TEAM_FIELDS, teamDefault(slug));
  return (
    <>
      <PageHeader
        title={t.short}
        back={{ href: "/fa-admin/teams", label: "ทีมชาติทุกชุด" }}
        description={
          <>
            {t.group} ทีมชาติไทย · หน้าเว็บ /thailand-national-football-team/{t.slug}
            <span className="mt-1 block text-xs text-slate-400">{saved ? `แก้ล่าสุด ${saved.at.toLocaleString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "medium", timeStyle: "short" })}${saved.by ? ` โดย ${saved.by}` : ""}` : "ยังใช้ข้อมูลเดิม (ยังไม่เคยแก้จากหลังบ้าน)"}</span>
          </>
        }
        actions={
          <Link href={`/thailand-national-football-team/${t.slug}`} target="_blank" className={btn.secondary}>
            <ArrowUpRight className="h-4 w-4" />
            ดูหน้าทีม
          </Link>
        }
      />
      <DocEditor key={saved?.at.toISOString() ?? "default"} docKey={teamKey(slug)} fields={TEAM_FIELDS} initial={data ?? {}} saved={!!saved} />
    </>
  );
}
