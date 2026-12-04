import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Crumbs, CsShell, h, headCoach } from "@/components/changsuek/CsUi";
import { CS_TEAMS, CS_UPDATED, type CsTeam } from "@/lib/changsuek";
import { FA_ARTICLES } from "@/lib/fa-articles";
import { faMeta } from "@/lib/fa-home";

export const metadata = faMeta({ title: "เลือกทีมชาติ — ช้างศึก", description: "เลือกดูทีมชาติไทยทุกชุด ฟุตบอลชาย ฟุตบอลหญิง ฟุตซอล และฟุตบอลชายหาด: รายชื่อนักเตะ ทีมงาน โปรแกรมและผลการแข่งขัน", path: "/chang-suek/teams", image: "/changsuek/crest.webp" });

// ภาพของชุดใหญ่ (ภาพปกข่าวทางการของสมาคมฯ)
const SENIORS = [
  { key: "men", title: "ทีมชาติชาย ชุดใหญ่", article: "dimKH" },
  { key: "women", title: "ทีมชาติหญิง ชุดใหญ่", article: "WkLHn" },
];

const detail = (t: CsTeam) => headCoach(t)?.name ?? (t.players.length ? `${t.players.length} นักเตะ` : "ข้อมูลทีม");

// หน้าเลือกทีม (เมนู "ทีมชาติ"): ชุดใหญ่สองทีมเป็นภาพ (ข้อความใต้ภาพ) · ชุดอื่นเป็นรายการแยกตามประเภท · เรียบ ไม่มีโมชัน
export default function TeamsPage() {
  const groups = [
    { title: "ฟุตบอลชาย ชุดเยาวชน", teams: CS_TEAMS.filter((t) => t.group === "ฟุตบอลชาย" && t.key !== "men") },
    { title: "ฟุตบอลหญิง ชุดเยาวชน", teams: CS_TEAMS.filter((t) => t.group === "ฟุตบอลหญิง" && t.key !== "women") },
    { title: "ฟุตซอล", teams: CS_TEAMS.filter((t) => t.group === "ฟุตซอล") },
    { title: "ฟุตบอลชายหาด", teams: CS_TEAMS.filter((t) => t.group === "ฟุตบอลชายหาด") },
  ];
  return (
    <CsShell>
      <div className="mx-auto max-w-6xl px-4 pt-28 sm:px-6">
        <Crumbs items={[{ href: "/chang-suek", label: "ช้างศึก" }, { label: "ทีมชาติ" }]} />
        <h1 className={`${h} mt-10 text-3xl font-semibold leading-snug sm:text-5xl`}>เลือกทีมชาติ</h1>

        <ul className="mt-10 grid gap-10 sm:mt-14 sm:grid-cols-2 sm:gap-8">
          {SENIORS.map((s, i) => {
            const t = CS_TEAMS.find((x) => x.key === s.key)!;
            const photo = FA_ARTICLES.find((a) => a.id === s.article)?.cover?.src;
            return (
              <li key={s.key}>
                <Link href={`/chang-suek/${t.slug}`} className="group block">
                  <span className="relative block aspect-3/2 overflow-hidden rounded-2xl bg-white/[0.06]">
                    {photo && <Image src={photo} alt="" fill priority={i === 0} sizes="(min-width: 640px) 36rem, 100vw" className="object-cover" />}
                  </span>
                  <span className="mt-5 flex items-center justify-between gap-4">
                    <span className="min-w-0">
                      <span className="block text-xl font-semibold group-hover:text-[#CDBB7E]">{s.title}</span>
                      <span className="mt-1 block text-sm text-white/55">{detail(t)}</span>
                    </span>
                    <ArrowRight aria-hidden className="h-5 w-5 flex-none text-white/50" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>

        {groups.map((g) => (
          <section key={g.title} className="mt-16 grid gap-4 border-t border-white/15 pt-10 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-10">
            <h2 className={`${h} text-xl font-semibold leading-relaxed`}>{g.title}</h2>
            <ul className="divide-y divide-white/10">
              {g.teams.map((t) => (
                <li key={t.slug}>
                  <Link href={`/chang-suek/${t.slug}`} className="group flex items-center justify-between gap-4 py-5 first:pt-0">
                    <span className="min-w-0">
                      <span className={`${h} block text-2xl font-semibold leading-snug group-hover:text-[#CDBB7E]`}>{t.short}</span>
                      <span className="mt-1 block truncate text-sm text-white/55">{detail(t)}</span>
                    </span>
                    <ArrowRight aria-hidden className="h-5 w-5 flex-none text-white/50" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <p className="mt-16 text-xs leading-relaxed text-white/45">ข้อมูล ณ {CS_UPDATED} · ภาพจากข่าวทางการของสมาคมฯ</p>
      </div>
    </CsShell>
  );
}
