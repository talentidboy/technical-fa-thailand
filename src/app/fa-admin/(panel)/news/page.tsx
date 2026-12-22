import Link from "next/link";
import { ImageIcon, Plus } from "lucide-react";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { Chip, EmptyBox, PageHeader, Tabs, btn, inputCls } from "@/components/admin/ui";
import { NewsRowActions } from "@/components/fa-admin/NewsRowActions";
import { MAX_HIGHLIGHTS, NEWS_CATEGORIES, newsCategoryLabel } from "@/lib/fa-cms/docs";

export const metadata = { title: "ข่าว" };

const PER_PAGE = 40;
const FILTERS: Record<string, { label: string; where: Prisma.FaNewsWhereInput }> = {
  all: { label: "ทั้งหมด", where: {} },
  highlight: { label: "เรื่องเด่น", where: { highlight: true } },
  hero: { label: "สไลด์หน้าแรก", where: { heroSlide: true } },
  hidden: { label: "ซ่อนอยู่", where: { published: false } },
};

// รายการข่าวของเว็บ FA Thailand — ค้นหา/กรองหมวด · ปุ่มลัดปักเรื่องเด่น สไลด์ เผยแพร่ ลบ ในแถว
export default async function FaNewsList({ searchParams }: { searchParams: Promise<{ q?: string; cat?: string; f?: string; page?: string }> }) {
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
        description={`กดที่ข่าวเพื่อแก้ · ปักเรื่องเด่นแล้ว ${hlCount}/${MAX_HIGHLIGHTS} ข่าว (ปักไม่ครบ ช่องที่เหลือสุ่มจากข่าวอื่น)`}
        actions={
          <Link href="/fa-admin/news/new" className={btn.primary}>
            <Plus className="h-4 w-4" />
            เขียนข่าว
          </Link>
        }
      />

      <Tabs active={f} tabs={Object.entries(FILTERS).map(([k, x], i) => ({ key: k, href: qs({ f: k === "all" ? "" : k, page: undefined }), label: x.label, count: counts[i] }))} />

      <form className="mt-5 flex flex-wrap gap-2" action="/fa-admin/news">
        {f !== "all" && <input type="hidden" name="f" value={f} />}
        <input name="q" defaultValue={q} placeholder="ค้นหาหัวข้อข่าว" className={`${inputCls} max-w-xs`} />
        <select name="cat" defaultValue={cat} className={`${inputCls} w-auto`}>
          <option value="">ทุกหมวด</option>
          {NEWS_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
        <button className={btn.secondary}>ค้นหา</button>
        {(q || cat) && (
          <Link href={qs({ q: undefined, cat: undefined, page: undefined })} className={btn.ghost}>
            ล้าง
          </Link>
        )}
      </form>

      {rows.length === 0 ? (
        <div className="mt-6">
          <EmptyBox title="ไม่พบข่าว">{q || cat ? "ลองเปลี่ยนคำค้นหรือหมวด" : "กด “เขียนข่าว” เพื่อเพิ่มข่าวแรก"}</EmptyBox>
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {rows.map((n) => {
            const img = n.thumbUrl ?? n.coverUrl;
            return (
              <li key={n.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                <Link href={`/fa-admin/news/${n.id}`} className="flex min-w-0 flex-1 items-center gap-4">
                  <span className="flex h-14 w-20 flex-none items-center justify-center overflow-hidden rounded-md bg-slate-100">
                    {img ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img width={96} height={64} decoding="async" src={img} alt="" className="h-full w-full object-cover" loading="lazy" />
                    ) : (
                      <ImageIcon className="h-4 w-4 text-slate-300" />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className={`line-clamp-2 text-sm font-medium hover:underline ${n.published ? "text-slate-900" : "text-slate-400"}`}>{n.title}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                      {n.publishedAt.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "numeric" })}
                      <span aria-hidden>·</span>
                      {newsCategoryLabel(n.category)}
                      {!n.published && <Chip tone="warn">ซ่อนอยู่</Chip>}
                      {n.heroSlide && n.published && <Chip>สไลด์หน้าแรก</Chip>}
                    </span>
                  </span>
                </Link>
                <NewsRowActions id={n.id} published={n.published} highlight={n.highlight} />
              </li>
            );
          })}
        </ul>
      )}

      {pages > 1 && (
        <nav aria-label="หน้า" className="mt-6 flex items-center justify-center gap-2 text-sm">
          {page > 1 && (
            <Link href={qs({ page: page - 1 })} className={btn.small}>
              ก่อนหน้า
            </Link>
          )}
          <span className="text-slate-500">
            หน้า {page} / {pages}
          </span>
          {page < pages && (
            <Link href={qs({ page: page + 1 })} className={btn.small}>
              ถัดไป
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
