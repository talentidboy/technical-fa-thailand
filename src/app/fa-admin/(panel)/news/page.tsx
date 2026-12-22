import { requireFaUser } from "@/lib/auth";
import Link from "next/link";
import { ImageIcon, Plus } from "lucide-react";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { Chip, EmptyBox, PageHeader, Tabs, btn, cardCls } from "@/components/fa-admin/ui";
import { NewsSearch } from "@/components/fa-admin/NewsSearch";
import { Thumb } from "@/components/ui/Thumb";
import { NewsRowActions } from "@/components/fa-admin/NewsRowActions";
import { MAX_HERO, MAX_HIGHLIGHTS, NEWS_CATEGORIES, newsCategoryLabel } from "@/lib/fa-cms/docs";

export const metadata = { title: "ข่าว" };

const PER_PAGE = 30;
const FILTERS: Record<string, { label: string; where: Prisma.FaNewsWhereInput }> = {
  all: { label: "ทั้งหมด", where: {} },
  highlight: { label: "เรื่องเด่น", where: { highlight: true } },
  hero: { label: "สไลด์หน้าแรก", where: { heroSlide: true } },
  hidden: { label: "ฉบับร่าง", where: { published: false } },
};

// รายการข่าวของเว็บ FA Thailand — แท็บสถานะ · ค้นหาแบบพิมพ์แล้วขึ้นเลย · กรองหมวด · กดแถวเพื่อแก้ · ดาว = ปักเรื่องเด่น
export default async function FaNewsList({ searchParams }: { searchParams: Promise<{ q?: string; cat?: string; f?: string; page?: string }> }) {
  await requireFaUser();
  const sp = await searchParams;
  const f = sp.f && FILTERS[sp.f] ? sp.f : "all";
  const cat = NEWS_CATEGORIES.some((c) => c.value === sp.cat) ? sp.cat! : "";
  const q = (sp.q ?? "").trim();
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.FaNewsWhereInput = { ...FILTERS[f].where, ...(cat ? { category: cat } : {}), ...(q ? { title: { contains: q, mode: "insensitive" } } : {}) };

  const [rows, count, counts, hlCount] = await Promise.all([
    prisma.faNews.findMany({
      where,
      orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
      select: { id: true, slug: true, title: true, category: true, publishedAt: true, thumbUrl: true, coverUrl: true, highlight: true, heroSlide: true, published: true },
    }),
    prisma.faNews.count({ where }),
    Promise.all(Object.values(FILTERS).map((x) => prisma.faNews.count({ where: x.where }))),
    prisma.faNews.count({ where: { highlight: true, published: true } }),
  ]);
  const pages = Math.max(1, Math.ceil(count / PER_PAGE));
  const qs = (p: Record<string, string | number | undefined>) => {
    const u = new URLSearchParams();
    const all = { q, cat, f: f === "all" ? "" : f, ...p };
    for (const [k, v] of Object.entries(all)) if (v) u.set(k, String(v));
    const s = u.toString();
    return s ? `/fa-admin/news?${s}` : "/fa-admin/news";
  };

  return (
    <>
      <PageHeader
        title="ข่าว"
        actions={
          <Link href="/fa-admin/news/new" className={btn.primary}>
            <Plus className="h-5 w-5" />
            เขียนข่าว
          </Link>
        }
      />

      <Tabs label="สถานะข่าว" active={f} tabs={Object.entries(FILTERS).map(([k, x], i) => ({ key: k, href: qs({ f: k === "all" ? "" : k, page: undefined }), label: x.label, count: counts[i] }))} />

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-3">
        <NewsSearch initial={q} />
        <nav aria-label="หมวดข่าว" className="flex flex-wrap gap-1">
          {[{ value: "", label: "ทุกหมวด" }, ...NEWS_CATEGORIES].map((c) => (
            <Link
              key={c.value}
              href={qs({ cat: c.value, page: undefined })}
              scroll={false}
              aria-current={cat === c.value ? "true" : undefined}
              className={`inline-flex h-10 items-center rounded-xl px-3.5 text-[15px] transition-colors ${cat === c.value ? "bg-adm-tint font-medium text-adm-blue" : "text-adm-soft hover:bg-adm-ink/5 hover:text-adm-ink"}`}
            >
              {c.label}
            </Link>
          ))}
        </nav>
      </div>

      {f === "highlight" && (
        <p className="mt-4 text-[15px] text-adm-soft">
          ปักได้ {MAX_HIGHLIGHTS} ข่าว ตอนนี้ {hlCount} ข่าว{hlCount < MAX_HIGHLIGHTS ? " ช่องที่เหลือเว็บสุ่มจากข่าวอื่น" : ""} · กดดาวเพื่อเลิกปัก
        </p>
      )}
      {f === "hero" && <p className="mt-4 text-[15px] text-adm-soft">เลือกได้ {MAX_HERO} ข่าว · เปิดข่าวแล้วกดสวิตช์ “ขึ้นสไลด์หน้าแรก” เพื่อเพิ่มหรือเอาออก</p>}

      {rows.length === 0 ? (
        <div className="mt-5">
          <EmptyBox title={q ? `ไม่พบข่าว “${q}”` : f === "hidden" ? "ไม่มีฉบับร่าง" : "ยังไม่มีข่าวในรายการนี้"}>
            {(q || cat) && (
              <Link href={qs({ q: undefined, cat: undefined, page: undefined })} className="font-medium text-adm-blue hover:underline">
                ล้างคำค้นและหมวด
              </Link>
            )}
          </EmptyBox>
        </div>
      ) : (
        <ul className={`mt-5 overflow-hidden py-2 ${cardCls}`}>
          {rows.map((n) => {
            const img = n.thumbUrl ?? n.coverUrl;
            return (
              <li key={n.id} className="flex items-center gap-2 pr-3 transition-colors hover:bg-adm-bg sm:pr-5">
                <Link href={`/fa-admin/news/${n.id}`} className="flex min-w-0 flex-1 items-center gap-4 py-3 pl-4 sm:gap-5 sm:pl-5">
                  <span className="flex aspect-[3/2] w-24 flex-none items-center justify-center overflow-hidden rounded-xl bg-[#e6eaf0] sm:w-32">
                    {img ? <Thumb src={img} alt="" width={128} height={86} loading="lazy" className="h-full w-full object-cover" /> : <ImageIcon className="h-5 w-5 text-[#9aa6b8]" />}
                  </span>
                  <span className="min-w-0">
                    <span className="line-clamp-2 text-base font-medium leading-snug">{n.title}</span>
                    <span className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-adm-soft">
                      {n.publishedAt.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "numeric" })}
                      <span>{newsCategoryLabel(n.category)}</span>
                      {!n.published && <Chip tone="warn">ฉบับร่าง</Chip>}
                      {n.heroSlide && n.published && <Chip tone="blue">สไลด์หน้าแรก</Chip>}
                    </span>
                  </span>
                </Link>
                <NewsRowActions id={n.id} title={n.title} published={n.published} highlight={n.highlight} />
              </li>
            );
          })}
        </ul>
      )}

      {pages > 1 && (
        <nav aria-label="หน้า" className="mt-6 flex items-center justify-center gap-4 text-[15px]">
          {page > 1 && (
            <Link href={qs({ page: page - 1 })} className={btn.secondary}>
              ก่อนหน้า
            </Link>
          )}
          <span className="text-adm-soft">
            หน้า {page} จาก {pages}
          </span>
          {page < pages && (
            <Link href={qs({ page: page + 1 })} className={btn.secondary}>
              ถัดไป
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
