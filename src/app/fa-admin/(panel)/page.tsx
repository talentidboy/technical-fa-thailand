import { requireFaUser } from "@/lib/auth";
import Link from "next/link";
import { ImageIcon, PenLine, Shirt, UserPlus, type LucideIcon } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Chip, MoreLink, PageHeader, Panel, cardCls } from "@/components/fa-admin/ui";
import { Thumb } from "@/components/ui/Thumb";
import { MAX_HERO, MAX_HIGHLIGHTS } from "@/lib/fa-cms/docs";
import { CS_TEAMS } from "@/lib/changsuek";

export const metadata = { title: "หน้าแรก" };

const day = (d: Date) => d.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "2-digit" });

const TASKS: { href: string; title: string; desc: string; icon: LucideIcon }[] = [
  { href: "/fa-admin/news/new", title: "เขียนข่าว", desc: "ข่าวสมาคมฯ หรือข่าวทีมชาติ", icon: PenLine },
  { href: "/fa-admin/teams", title: "เรียกตัวนักฟุตบอล", desc: "สร้างรอบใหม่ แล้วเลือกรายชื่อ", icon: Shirt },
  { href: "/fa-admin/players?new=1", title: "เพิ่มนักฟุตบอล", desc: "คนที่ยังไม่มีในระบบ", icon: UserPlus },
];

type Pick = { id: number; title: string; thumbUrl: string | null; coverUrl: string | null };
const PICK = { id: true, title: true, thumbUrl: true, coverUrl: true } as const;

// หน้าแรกของหลังบ้าน: งานที่ทำบ่อย · ข่าวที่กำลังแสดงบนหน้าแรกของเว็บ (สไลด์ + เรื่องเด่น) · ข่าวล่าสุด · รอบเรียกตัวล่าสุด
export default async function FaAdminHome() {
  await requireFaUser();
  const [hero, highlights, latest, rounds] = await Promise.all([
    prisma.faNews.findMany({ where: { heroSlide: true, published: true }, orderBy: [{ publishedAt: "desc" }, { id: "desc" }], take: MAX_HERO, select: PICK }),
    prisma.faNews.findMany({ where: { highlight: true, published: true }, orderBy: { publishedAt: "desc" }, take: MAX_HIGHLIGHTS, select: PICK }),
    prisma.faNews.findMany({ orderBy: [{ publishedAt: "desc" }, { id: "desc" }], take: 5, select: { ...PICK, publishedAt: true, published: true } }),
    prisma.ntCallup.findMany({ orderBy: [{ startsOn: "desc" }, { id: "desc" }], take: 5, select: { id: true, team: true, title: true, period: true, _count: { select: { players: true } } } }),
  ]);
  const short = (slug: string) => CS_TEAMS.find((t) => t.slug === slug)?.short ?? slug;

  return (
    <>
      <PageHeader title="วันนี้จะทำอะไร" description="กดบันทึกแล้ว หน้าเว็บเปลี่ยนทันที" />

      <div className="grid gap-4 sm:grid-cols-3">
        {TASKS.map((t, i) => (
          <Link
            key={t.href}
            href={t.href}
            className={`flex items-center gap-4 rounded-2xl p-5 transition-colors sm:flex-col sm:items-start sm:gap-8 lg:p-6 ${i === 0 ? "bg-adm-blue text-white hover:bg-adm-blue-dark" : "bg-white shadow-adm hover:bg-adm-tint"}`}
          >
            <t.icon className={`h-7 w-7 flex-none ${i === 0 ? "" : "text-adm-blue"}`} strokeWidth={1.8} />
            <span>
              <span className="block text-lg font-semibold leading-snug">{t.title}</span>
              <span className={`block text-[15px] ${i === 0 ? "text-white/80" : "text-adm-soft"}`}>{t.desc}</span>
            </span>
          </Link>
        ))}
      </div>

      <section className={`mt-6 p-6 ${cardCls}`}>
        <h2 className="normal-case text-[17px] font-semibold">ข่าวที่แสดงบนหน้าแรกของเว็บตอนนี้</h2>
        <div className="mt-5 grid gap-x-10 gap-y-8 lg:grid-cols-[5fr_3fr]">
          <Picks title="สไลด์ภาพใหญ่" count={`${hero.length}/${MAX_HERO}`} href="/fa-admin/news?f=hero" list={hero} cols="lg:grid-cols-5" empty="ยังไม่ได้เลือก เว็บใช้ข่าวล่าสุดที่มีภาพให้อัตโนมัติ" />
          <Picks
            title="เรื่องเด่น"
            count={`${highlights.length}/${MAX_HIGHLIGHTS}`}
            href="/fa-admin/news?f=highlight"
            list={highlights}
            empty="ยังไม่ได้ปัก เว็บสุ่มจากข่าวที่มีภาพให้อัตโนมัติ"
            more={highlights.length < MAX_HIGHLIGHTS ? `อีก ${MAX_HIGHLIGHTS - highlights.length} ช่องสุ่มจากข่าวอื่น` : undefined}
          />
        </div>
      </section>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        <Panel title="ข่าวล่าสุด" actions={<MoreLink href="/fa-admin/news">ข่าวทั้งหมด</MoreLink>} flush>
          {latest.length === 0 && <p className="px-6 pb-4 text-[15px] text-adm-soft">ยังไม่มีข่าว</p>}
          <ul>
            {latest.map((n) => (
              <li key={n.id}>
                <Link href={`/fa-admin/news/${n.id}`} className="flex items-center gap-4 px-6 py-2.5 transition-colors hover:bg-adm-bg">
                  <NewsImg n={n} className="h-12 w-18" w={72} h={48} />
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-1 text-[15px]">{n.title}</span>
                    <span className="mt-0.5 flex items-center gap-2 text-[13px] text-adm-soft">
                      {day(n.publishedAt)}
                      {!n.published && <Chip tone="warn">ฉบับร่าง</Chip>}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="รอบเรียกตัวล่าสุด" actions={<MoreLink href="/fa-admin/teams">ทุกทีม</MoreLink>} flush>
          {rounds.length === 0 && <p className="px-6 pb-4 text-[15px] text-adm-soft">ยังไม่มีรอบเรียกตัว</p>}
          <ul>
            {rounds.map((r) => (
              <li key={r.id}>
                <Link href={`/fa-admin/teams/${r.team}/callups/${r.id}`} className="flex min-h-17 items-center gap-4 px-6 py-2.5 transition-colors hover:bg-adm-bg">
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-1 text-[15px]">
                      <b className="font-semibold">{short(r.team)}</b> {r.title}
                    </span>
                    <span className="mt-0.5 block text-[13px] text-adm-soft">{r.period}</span>
                  </span>
                  <span className="flex-none text-sm tabular-nums text-adm-soft">{r._count.players} คน</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}

function NewsImg({ n, className, w, h }: { n: Pick; className: string; w: number; h: number }) {
  const src = n.thumbUrl ?? n.coverUrl;
  return (
    <span className={`flex flex-none items-center justify-center overflow-hidden rounded-lg bg-[#e6eaf0] ${className}`}>
      {src ? <Thumb src={src} alt="" width={w} height={h} loading="lazy" className="h-full w-full object-cover" /> : <ImageIcon className="h-5 w-5 text-[#9aa6b8]" />}
    </span>
  );
}

function Picks({ title, count, href, list, empty, more, cols = "" }: { title: string; count: string; href: string; list: Pick[]; empty: string; more?: string; cols?: string }) {
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-[15px] font-medium">
          {title} <span className="ml-1 tabular-nums text-adm-faint">{count}</span>
        </h3>
        <MoreLink href={href}>เปลี่ยน</MoreLink>
      </div>
      {list.length === 0 ? (
        <p className="mt-1 text-[15px] text-adm-soft">{empty}</p>
      ) : (
        <ul className={`mt-2 grid grid-cols-3 gap-3 ${cols}`}>
          {list.map((n) => (
            <li key={n.id}>
              <Link href={`/fa-admin/news/${n.id}`} className="group block">
                <NewsImg n={n} className="aspect-[3/2] w-full" w={176} h={118} />
                <span className="mt-1.5 line-clamp-2 text-[13px] leading-snug text-adm-soft group-hover:text-adm-blue">{n.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {list.length > 0 && more && <p className="mt-2 text-[13px] text-adm-faint">{more}</p>}
    </div>
  );
}
