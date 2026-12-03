import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, CalendarDays } from "lucide-react";
import { CopyLinkButton } from "@/components/course/CopyLinkButton";
import { NewsCard, h } from "@/components/fa-home/ui";
import { FA_ARTICLES, faArticleHref, type FaArticle, type FaBlock, type FaImage } from "@/lib/fa-articles";
import { faNewsDate } from "@/lib/fa-home";

// หน้าอ่านข่าวฉบับเต็มที่ดึงมาจาก fathailand.org (/news/fa-<id>) — หน้าตาเดียวกับหน้าอ่านข่าวในระบบ อ่านจบในเว็บเรา ไม่ส่งออกไปเว็บอื่น
// ภาพหลายภาพติดกัน (เช่น ภาพบรรยากาศ) จัดเป็นตาราง 2 คอลัมน์
type Part = { kind: "text"; b: Exclude<FaBlock, { img: FaImage }> } | { kind: "gallery"; imgs: FaImage[] };

export function FaArticleView({ a }: { a: FaArticle }) {
  const parts: Part[] = [];
  for (const b of a.blocks) {
    if ("img" in b) {
      const last = parts[parts.length - 1];
      if (last?.kind === "gallery") last.imgs.push(b.img);
      else parts.push({ kind: "gallery", imgs: [b.img] });
    } else parts.push({ kind: "text", b });
  }
  const others = FA_ARTICLES.filter((x) => x.id !== a.id).slice(0, 3);
  let firstP = true;

  return (
    <div className="flex flex-col text-slate-900">
      {/* หัวข่าว */}
      <section className="relative isolate overflow-hidden rounded-b-[2.5rem] bg-[#0C3A5D] text-white sm:rounded-b-[3.5rem]">
        <span aria-hidden className="absolute -right-24 -top-32 -z-10 h-96 w-96 rounded-full bg-[#9B8740]/25 blur-3xl" />
        <div className={`mx-auto max-w-4xl px-4 pt-8 sm:px-6 sm:pt-12 ${a.cover ? "pb-36 sm:pb-52" : "pb-12 sm:pb-16"}`}>
          <Link href="/news" className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white/10 px-4 text-sm font-medium text-white/80 transition-colors hover:bg-white/20 hover:text-white">
            <ArrowLeft className="h-4 w-4" />
            ข่าวสารทั้งหมด
          </Link>
          <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-white/70">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-4 w-4 text-[#CDBB7E]" />
              {faNewsDate(a.date)}
            </span>
            <span className="text-white/40">·</span>
            <span>สมาคมกีฬาฟุตบอลแห่งประเทศไทยฯ</span>
          </p>
          <h1 className={`${h} mt-4 text-3xl font-semibold leading-tight sm:text-5xl sm:leading-tight`}>{a.title}</h1>
        </div>
      </section>

      {/* ภาพปก — วางคร่อมแถบหัวข่าว (สัดส่วนตามภาพจริง) */}
      {a.cover && (
        <div className="mx-auto -mt-28 w-full max-w-5xl px-4 sm:-mt-40 sm:px-6">
          <div className="overflow-hidden rounded-3xl bg-slate-200 shadow-[0_40px_80px_-40px_rgb(4_34_58/0.7)] ring-1 ring-black/5 sm:rounded-[2rem]">
            <Image src={a.cover.src} alt={a.title} width={a.cover.w} height={a.cover.h} priority sizes="(min-width: 1024px) 64rem, 100vw" className="max-h-[75vh] w-full object-cover" />
          </div>
        </div>
      )}

      {/* เนื้อข่าว */}
      <article className="mx-auto w-full max-w-2xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
        <div className="space-y-6 text-[1.0625rem] leading-[1.9] text-slate-700">
          {parts.map((part, i) => {
            if (part.kind === "gallery")
              return (
                <div key={i} className={`grid gap-3 ${part.imgs.length > 1 ? "sm:grid-cols-2" : ""}`}>
                  {part.imgs.map((img) => (
                    <Image key={img.src} src={img.src} alt="" width={img.w} height={img.h} sizes="(min-width: 640px) 42rem, 100vw" className="h-auto w-full rounded-3xl ring-1 ring-black/5" />
                  ))}
                </div>
              );
            const b = part.b;
            if ("tags" in b)
              return (
                <ul key={i} className="flex flex-wrap gap-2">
                  {b.tags.map((t) => (
                    <li key={t} className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#0C3A5D] ring-1 ring-black/5">
                      {t}
                    </li>
                  ))}
                </ul>
              );
            const text = "h" in b ? b.h : b.p;
            const lead = "p" in b && firstP;
            if ("p" in b) firstP = false;
            return (
              <p key={i} className={"h" in b ? `${h} text-lg font-medium leading-snug text-[#0C3A5D]` : lead ? "text-lg font-medium leading-[1.85] text-slate-900 sm:text-xl" : undefined}>
                {text.split("\n").map((line, j) => (
                  <span key={j}>
                    {j > 0 && <br />}
                    {line}
                  </span>
                ))}
              </p>
            );
          })}
        </div>

        <div className="mt-10 flex justify-end border-t border-slate-200 pt-8">
          <CopyLinkButton
            path={faArticleHref(a.id)}
            label="คัดลอกลิงก์ข่าว"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-slate-700 ring-1 ring-black/10 transition-colors hover:bg-slate-50"
          />
        </div>
      </article>

      {/* ข่าวอื่นๆ */}
      <section className="px-4 pt-4 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className={`${h} text-3xl font-semibold text-[#0C3A5D] sm:text-4xl`}>ข่าวอื่นๆ</h2>
            <Link href="/news" className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white px-5 text-sm font-semibold text-[#0C3A5D] ring-1 ring-[#0C3A5D]/15 transition-colors hover:bg-[#0C3A5D] hover:text-white">
              ดูข่าวทั้งหมด <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {others.map((o) => (
              <NewsCard key={o.id} n={{ key: o.id, title: o.title, date: faNewsDate(o.date), image: `/fa-content/news/${o.id}.webp`, href: faArticleHref(o.id), external: false }} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
