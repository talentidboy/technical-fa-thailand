import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { CopyLinkButton } from "@/components/course/CopyLinkButton";
import { ArticleHero, PageShell, SectionTitle, WRAP, readMinutes } from "@/components/fa-home/FaPage";
import { Rv } from "@/components/fa-home/FaMotion";
import { NewsCard, h } from "@/components/fa-home/ui";
import fx from "@/components/fa-home/fa.module.css";
import { faArticleHref, type FaArticle, type FaBlock, type FaImage } from "@/lib/fa-articles";
import type { FaNewsMeta } from "@/lib/fa-cms/store";
import { faNewsDate } from "@/lib/fa-home";
import { NT_MEN, NT_WOMEN } from "@/lib/nt-labels";

// หน้าอ่านข่าวทางการของสมาคมฯ (/news/fa-<id>) — แบบหน้าอ่านข่าวฟุตบอลทีมชาติไทย: ภาพปกเต็มกว้าง (ซูมช้า + parallax) หัวข่าวตัวใหญ่
// เนื้อข่าวคอลัมน์อ่านง่ายบนพื้นสว่าง · ย่อหน้าแรกมีเส้นทอง · ภาพหลายภาพติดกันจัดเป็นตาราง (เปิดม่านขึ้น) · ข่าวหมวดเดียวกัน
type Part = { kind: "text"; b: Exclude<FaBlock, { img: FaImage }> } | { kind: "gallery"; imgs: FaImage[] };
const TAG_TH = (t?: string | null) => (t === "National Team Women" ? NT_WOMEN : t === "National Team Men" ? NT_MEN : "ข่าวสมาคมฯ");

// all = ข่าวที่เผยแพร่ทั้งหมด (ใช้เลือกข่าวอื่นๆ ท้ายหน้า) · link = ลิงก์ที่เกี่ยวข้องที่ใส่ไว้ในหลังบ้าน
export function FaArticleView({ a, all, link }: { a: FaArticle; all: FaNewsMeta[]; link?: string | null }) {
  const parts: Part[] = [];
  for (const b of a.blocks) {
    if ("img" in b) {
      const last = parts[parts.length - 1];
      if (last?.kind === "gallery") last.imgs.push(b.img);
      else parts.push({ kind: "gallery", imgs: [b.img] });
    } else parts.push({ kind: "text", b });
  }
  const tag = TAG_TH(a.tag);
  const same = all.filter((x) => x.id !== a.id && (x.tag ?? null) === (a.tag ?? null));
  const others = (same.length >= 3 ? same : all.filter((x) => x.id !== a.id)).slice(0, 3);
  const text = a.blocks.map((b) => ("p" in b ? b.p : "h" in b ? b.h : "")).join("");
  let firstP = true;

  return (
    <PageShell>
      <ArticleHero title={a.title} date={faNewsDate(a.date)} tag={tag} image={a.cover?.src} minutes={readMinutes(text)} />

      <article className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="space-y-7 text-[1.0625rem] leading-[1.95] text-slate-700">
          {parts.map((part, i) => {
            if (part.kind === "gallery")
              return (
                <div key={i} className={`grid gap-3 ${part.imgs.length > 1 ? "sm:grid-cols-2" : ""}`}>
                  {part.imgs.map((img, k) => (
                    <Rv key={img.src} v="clip" delay={(k % 2) * 100}>
                      <Image src={img.src} alt="" width={img.w} height={img.h} sizes="(min-width: 640px) 46rem, 100vw" className="h-auto w-full rounded-[1.5rem] ring-1 ring-black/5" />
                    </Rv>
                  ))}
                </div>
              );
            const b = part.b;
            if ("tags" in b)
              return (
                <ul key={i} className="flex flex-wrap gap-2">
                  {b.tags.map((t) => (
                    <li key={t} className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#9B7F2E] ring-1 ring-[#041627]/10">
                      {t}
                    </li>
                  ))}
                </ul>
              );
            const body = "h" in b ? b.h : b.p;
            const lead = "p" in b && firstP;
            if ("p" in b) firstP = false;
            return (
              <p key={i} className={"h" in b ? `${h} pt-2 text-2xl font-bold leading-snug text-[#041627]` : lead ? "border-l-4 border-[#E3C46B] pl-5 text-lg font-medium leading-[1.85] text-[#041627] sm:text-xl" : undefined}>
                {body.split("\n").map((line, j) => (
                  <span key={j}>
                    {j > 0 && <br />}
                    {line}
                  </span>
                ))}
              </p>
            );
          })}
        </div>

        {link && (
          <a href={link} target="_blank" rel="noopener noreferrer" className="mt-10 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-[#041627] ring-1 ring-[#041627]/15 transition-colors hover:bg-[#F2F5F9]">
            ลิงก์ที่เกี่ยวข้อง <ArrowUpRight className="h-4 w-4" />
          </a>
        )}

        <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-[#041627]/10 pt-8">
          <Link href="/news" className={`${fx.uline} inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[#041627]`}>
            <ArrowLeft className="h-4 w-4" /> ข่าวสารทั้งหมด
          </Link>
          <CopyLinkButton
            path={faArticleHref(a.id)}
            label="คัดลอกลิงก์ข่าว"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#041627] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0C3A5D]"
          />
        </div>
      </article>

      {/* ข่าวอื่นๆ (หมวดเดียวกันก่อน) */}
      <section className={`${WRAP} pb-36 pt-8`}>
        <SectionTitle kicker="More News" title={a.tag ? `ข่าว${tag}อื่นๆ` : "ข่าวอื่นๆ"} href="/news" more="ข่าวทั้งหมด" className="mb-10" />
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {others.map((o, i) => (
            <li key={o.id}>
              <Rv v="clip" delay={i * 100} className="h-full">
                <NewsCard n={{ key: o.id, title: o.title, date: faNewsDate(o.date), image: o.thumb, href: faArticleHref(o.id), external: false, tag: o.tag ?? null }} />
              </Rv>
            </li>
          ))}
        </ul>
      </section>
    </PageShell>
  );
}
